'use client';

import React, { useState } from 'react';
import {
  AquaProtocolContract,
  Address,
  HexString,
} from '@1inch/aqua-sdk';
import {
  useAccount,
  useWriteContract,
  useReadContract,
  useWaitForTransactionReceipt,
  usePublicClient,
  useSendTransaction
} from 'wagmi';
import {
  encodeAbiParameters,
  parseUnits,
  encodeFunctionData
} from 'viem';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { NextPage } from 'next';
import Head from 'next/head';
import styles from '../styles/Home.module.css';

// Addresses
const aquaAddress = "0x499943e74fb0ce105688beee8ef2abec5d936d31" as `0x${string}`;
const app = '0x48393f1D300671CA9c8a8Ec7cfD973B4f87059E0' as `0x${string}`; // XYCSwap
const routerAddress = '0xDA149F553F7AE3e517A190731d39699B844ba74b' as `0x${string}`; // TestTrader
const WETH = '0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9' as `0x${string}`;
const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as `0x${string}`;
const recipientAddress = '0x955bc37114f42f0abf209c81e41fef5cc53cb51f' as `0x${string}`;

const aqua = new AquaProtocolContract(new Address(aquaAddress));

const Home: NextPage = () => {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState('');
  const [txHash, setTxHash] = useState('');

  // Editable fields
  const [maker, setMaker] = useState<string>('');
  const [token0, setToken0] = useState<string>(WETH);
  const [token1, setToken1] = useState<string>(USDC);
  const [feeBps, setFeeBps] = useState<string>('0');
  const [salt, setSalt] = useState<string>(`0x${Date.now().toString(16).padStart(64, '0')}`);
  const [amount0, setAmount0] = useState<string>('0.02');
  const [amount1, setAmount1] = useState<string>('5');
  const [swapAmountIn, setSwapAmountIn] = useState<string>('5');
  const [transferAmount, setTransferAmount] = useState<string>('0.02');
  const [transferTo, setTransferTo] = useState<string>(recipientAddress);

  // Hooks
  const { writeContract: approveWETH } = useWriteContract();
  const { writeContract: approveUSDC } = useWriteContract();
  const { writeContract: approveUSDCForSwap } = useWriteContract();
  const { writeContract: transferWETHContract } = useWriteContract();
  const { sendTransaction: sendShip, data: shipData } = useSendTransaction();
  const { sendTransaction: sendSwap, data: swapData } = useSendTransaction();
  const { sendTransaction: sendDock, data: dockData } = useSendTransaction();

  // Wait for receipts
  const shipReceipt = useWaitForTransactionReceipt({ hash: shipData });
  const swapReceipt = useWaitForTransactionReceipt({ hash: swapData });
  const dockReceipt = useWaitForTransactionReceipt({ hash: dockData });

  // Set maker to connected address if available
  React.useEffect(() => {
    if (address && !maker) {
      setMaker(address);
    }
  }, [address, maker]);

  // Prevent hydration mismatch
  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Compute strategy data
  const strategyData = maker ? {
    maker: maker as `0x${string}`,
    token0: token0 as `0x${string}`,
    token1: token1 as `0x${string}`,
    feeBps: BigInt(feeBps),
    salt: salt as `0x${string}`
  } : null;

  const strategy = strategyData ? encodeAbiParameters(
    [
      {
        name: 'strategy',
        type: 'tuple',
        components: [
          { name: 'maker', type: 'address' },
          { name: 'token0', type: 'address' },
          { name: 'token1', type: 'address' },
          { name: 'feeBps', type: 'uint256' },
          { name: 'salt', type: 'bytes32' }
        ]
      }
    ],
    [strategyData]
  ) : '';

  const strategyHash = strategy ? AquaProtocolContract.calculateStrategyHash(new HexString(strategy)) : null;

  const handleApproveTokens = () => {
    setStatus('Approving tokens...');
    approveWETH({
      address: token0 as `0x${string}`,
      abi: [
        {
          type: 'function',
          name: 'approve',
          inputs: [
            { name: 'spender', type: 'address' },
            { name: 'value', type: 'uint256' }
          ],
          outputs: [{ type: 'bool' }],
          stateMutability: 'nonpayable'
        }
      ],
      functionName: 'approve',
      args: [aquaAddress, parseUnits(amount0, 18)]
    });

    approveUSDC({
      address: token1 as `0x${string}`,
      abi: [
        {
          type: 'function',
          name: 'approve',
          inputs: [
            { name: 'spender', type: 'address' },
            { name: 'value', type: 'uint256' }
          ],
          outputs: [{ type: 'bool' }],
          stateMutability: 'nonpayable'
        }
      ],
      functionName: 'approve',
      args: [aquaAddress, parseUnits(amount1, 6)]
    });
    setStatus('Tokens approved');
  };

  const handleShip = async () => {
    if (!strategyData || !strategy) return;
    setStatus('Shipping liquidity...');
    const shipTx = aqua.ship({
      app: new Address(app),
      strategy: new HexString(strategy),
      amountsAndTokens: [
        { token: new Address(token1), amount: parseUnits(amount1, 6) },
        { token: new Address(token0), amount: parseUnits(amount0, 18) }
      ]
    });
    sendShip({
      to: shipTx.to as `0x${string}`,
      data: shipTx.data as `0x${string}`,
      value: shipTx.value ? BigInt(shipTx.value.toString()) : 0n
    });
  };

  const handleSwap = async () => {
    if (!strategyData) return;
    setStatus('Swapping...');
    const srcAmount = parseUnits(swapAmountIn, 6);
    const isZeroForOne = strategyData.token0 === token1;
    const swapDataEncoded = encodeFunctionData({
      abi: [
        {
          type: 'function',
          name: 'swap',
          inputs: [
            { name: 'app', type: 'address' },
            {
              name: 'strategy',
              type: 'tuple',
              components: [
                { name: 'maker', type: 'address' },
                { name: 'token0', type: 'address' },
                { name: 'token1', type: 'address' },
                { name: 'feeBps', type: 'uint256' },
                { name: 'salt', type: 'bytes32' }
              ]
            },
            { name: 'zeroForOne', type: 'bool' },
            { name: 'amountIn', type: 'uint256' }
          ],
          outputs: [{ name: 'amountOut', type: 'uint256' }],
          stateMutability: 'nonpayable'
        }
      ],
      functionName: 'swap',
      args: [app, strategyData, isZeroForOne, srcAmount]
    });
    sendSwap({
      to: routerAddress,
      data: swapDataEncoded
    });
  };

  const handleDock = async () => {
    if (!strategyHash) return;
    setStatus('Docking liquidity...');
    const dockTx = aqua.dock({
      app: new Address(app),
      strategyHash,
      tokens: [new Address(token1), new Address(token0)]
    });
    sendDock({
      to: dockTx.to as `0x${string}`,
      data: dockTx.data as `0x${string}`,
      value: dockTx.value ? BigInt(dockTx.value.toString()) : 0n
    });
  };

  const handleTransfer = () => {
    setStatus('Transferring...');
    transferWETHContract({
      address: token0 as `0x${string}`,
      abi: [
        {
          type: 'function',
          name: 'transfer',
          inputs: [
            { name: 'to', type: 'address' },
            { name: 'amount', type: 'uint256' }
          ],
          outputs: [{ type: 'bool' }]
        }
      ],
      functionName: 'transfer',
      args: [transferTo as `0x${string}`, parseUnits(transferAmount, 18)]
    });
  };

  // Update status based on receipts
  React.useEffect(() => {
    if (shipReceipt.isSuccess) {
      setTxHash(shipData || '');
      setStatus('Ship successful');
    }
    if (swapReceipt.isSuccess) {
      setTxHash(swapData || '');
      setStatus('Swap successful');
    }
    if (dockReceipt.isSuccess) {
      setTxHash(dockData || '');
      setStatus('Dock successful');
    }
  }, [shipReceipt, swapReceipt, dockReceipt, shipData, swapData, dockData]);

  return (
    <div className={styles.container}>
      <Head>
        <title>poorps - Aqua Protocol Frontend</title>
        <meta name="description" content="Interact with Aqua Protocol on Sepolia" />
      </Head>

      <header className={styles.header}>
        <div className={styles.logo}>
          <h1>poorps</h1>
          <span>Aqua Protocol Demo</span>
        </div>
        <nav className={styles.nav}>
          <a href="/dex" className={styles.navLink}>DEX</a>
          <ConnectButton />
        </nav>
      </header>

      <main className={styles.main}>
        <div className={styles.hero}>
          <h2>Welcome to poorps</h2>
          <p className={styles.description}>
            Aqua Protocol is a decentralized liquidity management system. This demo allows you to ship liquidity, perform swaps (pull/push), and dock liquidity on Sepolia testnet.
          </p>
        </div>

        {isConnected && (
          <div className={styles.content}>
            <div className={styles.card}>
              <h3>Strategy Configuration</h3>
              <div className={styles.formGrid}>
                <div className={styles.inputGroup}>
                  <label>Maker</label>
                  <input value={maker} onChange={e => setMaker(e.target.value)} />
                </div>
                <div className={styles.inputGroup}>
                  <label>Token0</label>
                  <input value={token0} onChange={e => setToken0(e.target.value)} />
                </div>
                <div className={styles.inputGroup}>
                  <label>Token1</label>
                  <input value={token1} onChange={e => setToken1(e.target.value)} />
                </div>
                <div className={styles.inputGroup}>
                  <label>Fee BPS</label>
                  <input value={feeBps} onChange={e => setFeeBps(e.target.value)} />
                </div>
                <div className={styles.inputGroup}>
                  <label>Salt</label>
                  <input value={salt} onChange={e => setSalt(e.target.value)} />
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <div className={styles.card}>
                <h3>1. Approve Tokens</h3>
                <div className={styles.formRow}>
                  <div className={styles.inputGroup}>
                    <label>Amount0 (WETH)</label>
                    <input value={amount0} onChange={e => setAmount0(e.target.value)} />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>Amount1 (USDC)</label>
                    <input value={amount1} onChange={e => setAmount1(e.target.value)} />
                  </div>
                </div>
                <button className={styles.button} onClick={handleApproveTokens}>Approve Tokens</button>
              </div>

              <div className={styles.card}>
                <h3>2. Ship Liquidity</h3>
                <button className={styles.button} onClick={handleShip}>Ship</button>
              </div>

              <div className={styles.card}>
                <h3>3. Swap (Pull/Push)</h3>
                <div className={styles.inputGroup}>
                  <label>Amount In (USDC)</label>
                  <input value={swapAmountIn} onChange={e => setSwapAmountIn(e.target.value)} />
                </div>
                <div className={styles.buttonGroup}>
                  <button className={styles.buttonSecondary} onClick={() => approveUSDCForSwap({
                    address: token1 as `0x${string}`,
                    abi: [
                      {
                        type: 'function',
                        name: 'approve',
                        inputs: [
                          { name: 'spender', type: 'address' },
                          { name: 'value', type: 'uint256' }
                        ],
                        outputs: [{ type: 'bool' }],
                        stateMutability: 'nonpayable'
                      }
                    ],
                    functionName: 'approve',
                    args: [routerAddress, parseUnits(swapAmountIn, 6)]
                  })}>Approve for Swap</button>
                  <button className={styles.button} onClick={handleSwap}>Swap</button>
                </div>
              </div>

              <div className={styles.card}>
                <h3>4. Dock Liquidity</h3>
                <button className={styles.button} onClick={handleDock}>Dock</button>
              </div>

              <div className={styles.card}>
                <h3>Transfer WETH</h3>
                <div className={styles.formRow}>
                  <div className={styles.inputGroup}>
                    <label>Amount</label>
                    <input value={transferAmount} onChange={e => setTransferAmount(e.target.value)} />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>To</label>
                    <input value={transferTo} onChange={e => setTransferTo(e.target.value)} />
                  </div>
                </div>
                <button className={styles.button} onClick={handleTransfer}>Transfer</button>
              </div>
            </div>

            <div className={styles.status}>
              <div className={styles.statusCard}>
                <h4>Status: {status}</h4>
                {txHash && (
                  <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noopener noreferrer" className={styles.link}>
                    View Transaction
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {!isConnected && mounted && (
          <div className={styles.connectPrompt}>
            <div className={styles.card}>
              <h3>Connect Your Wallet</h3>
              <p>Please connect your wallet to interact with the Aqua Protocol.</p>
              <div className={styles.demoSection}>
                <h4>Strategy Configuration (Demo Values)</h4>
                <div className={styles.formGrid}>
                  <div className={styles.inputGroup}>
                    <label>Maker</label>
                    <input value={maker} onChange={e => setMaker(e.target.value)} disabled />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>Token0</label>
                    <input value={token0} onChange={e => setToken0(e.target.value)} disabled />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>Token1</label>
                    <input value={token1} onChange={e => setToken1(e.target.value)} disabled />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>Fee BPS</label>
                    <input value={feeBps} onChange={e => setFeeBps(e.target.value)} disabled />
                  </div>
                  <div className={styles.inputGroup}>
                    <label>Salt</label>
                    <input value={salt} onChange={e => setSalt(e.target.value)} disabled />
                  </div>
                </div>
              </div>

              <h4>Actions (Disabled - Connect Wallet First)</h4>
              <div className={styles.disabledActions}>
                <button className={styles.button} disabled>Approve Tokens</button>
                <button className={styles.button} disabled>Ship</button>
                <button className={styles.button} disabled>Swap</button>
                <button className={styles.button} disabled>Dock</button>
                <button className={styles.button} disabled>Transfer</button>
              </div>
            </div>
          </div>
        )}

        {!mounted && (
          <div className={styles.loading}>
            <div className={styles.card}>
              <h3>Loading...</h3>
              <p>Connecting to the blockchain...</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;
