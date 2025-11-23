import React, { useState } from 'react';
import {
  AquaProtocolContract,
  Address,
  HexString,
  AQUA_CONTRACT_ADDRESSES,
  NetworkEnum,
  ShippedEvent,
  PulledEvent,
  PushedEvent,
  DockedEvent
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
import { sepolia } from 'wagmi/chains';
import { ConnectButton } from '@rainbow-me/rainbowkit';

// Addresses
const aquaAddress = "0x499943e74fb0ce105688beee8ef2abec5d936d31" as `0x${string}`;
const app = '0x48393f1D300671CA9c8a8Ec7cfD973B4f87059E0' as `0x${string}`; // XYCSwap
const routerAddress = '0xDA149F553F7AE3e517A190731d39699B844ba74b' as `0x${string}`; // TestTrader
const WETH = '0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9' as `0x${string}`;
const USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as `0x${string}`;
const recipientAddress = '0x955bc37114f42f0abf209c81e41fef5cc53cb51f' as `0x${string}`; // Some recipient

const aqua = new AquaProtocolContract(new Address(aquaAddress));

export default function AquaUI() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const [status, setStatus] = useState('');
  const [txHash, setTxHash] = useState('');

  // Compute strategy data based on connected address
  const strategyData = address ? {
    maker: address,
    token0: WETH,
    token1: USDC,
    feeBps: 0n,
    salt: '0x0000000000000000000000000000000000000000000000000000000000000018' as `0x${string}`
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

  // Ship Liquidity
  const { sendTransaction: sendShip, data: shipData } = useSendTransaction();
  const { isLoading: shipLoading, isSuccess: shipSuccess } = useWaitForTransactionReceipt({
    hash: shipData,
  });

  // Approve WETH
  const { writeContract: approveWETH, data: approveWETHData } = useWriteContract();
  const { isLoading: approveWETHLoading } = useWaitForTransactionReceipt({
    hash: approveWETHData,
  });

  // Approve USDC
  const { writeContract: approveUSDC, data: approveUSDCData } = useWriteContract();
  const { isLoading: approveUSDCLoading } = useWaitForTransactionReceipt({
    hash: approveUSDCData,
  });

  // Swap
  const { sendTransaction: sendSwap, data: swapData } = useSendTransaction();
  const { isLoading: swapLoading, isSuccess: swapSuccess } = useWaitForTransactionReceipt({
    hash: swapData,
  });

  // Approve USDC for swap
  const { writeContract: approveUSDCForSwap, data: approveUSDCForSwapData } = useWriteContract();

  // Dock
  const { sendTransaction: sendDock, data: dockData } = useSendTransaction();
  const { isLoading: dockLoading, isSuccess: dockSuccess } = useWaitForTransactionReceipt({
    hash: dockData,
  });

  // Transfer WETH
  const { writeContract: transferWETH, data: transferWETHData } = useWriteContract();

  const handleApproveTokens = async () => {
    setStatus('Approving tokens...');
    try {
      // Approve WETH
      approveWETH({
        address: WETH,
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
        args: [aquaAddress, parseUnits('10', 18)]
      });

      // Approve USDC
      approveUSDC({
        address: USDC,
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
        args: [aquaAddress, parseUnits('10000', 6)]
      });

      setStatus('Tokens approved');
    } catch (error) {
      setStatus('Approval failed: ' + (error as Error).message);
    }
  };

  const handleShipLiquidity = async () => {
    if (!strategyData || !strategy) return;
    setStatus('Shipping liquidity...');
    try {
      const shipTx = aqua.ship({
        app: new Address(app),
        strategy: new HexString(strategy),
        amountsAndTokens: [
          { token: new Address(USDC), amount: parseUnits('5', 6) },
          { token: new Address(WETH), amount: parseUnits('0.02', 18) }
        ]
      });

      sendShip({
        to: shipTx.to as `0x${string}`,
        data: shipTx.data as `0x${string}`,
        value: shipTx.value ? BigInt(shipTx.value.toString()) : 0n
      });

      if (shipSuccess) {
        setTxHash(shipData!);
        setStatus('Liquidity shipped successfully');
      }
    } catch (error) {
      setStatus('Ship failed: ' + (error as Error).message);
    }
  };

  const handleApproveForSwap = async () => {
    setStatus('Approving USDC for swap...');
    approveUSDCForSwap({
      address: USDC,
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
      args: [routerAddress, parseUnits('5', 6)]
    });
  };

  const handleSwapLiquidity = async () => {
    if (!strategyData) return;
    setStatus('Swapping liquidity...');
    try {
      const srcAmount = parseUnits('5', 6);
      const isZeroForOne = strategyData.token0 === USDC;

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

      if (swapSuccess) {
        setTxHash(swapData!);
        setStatus('Swap successful');
      }
    } catch (error) {
      setStatus('Swap failed: ' + (error as Error).message);
    }
  };

  const handleDockLiquidity = async () => {
    if (!strategyHash) return;
    setStatus('Docking liquidity...');
    try {
      const dockTx = aqua.dock({
        app: new Address(app),
        strategyHash,
        tokens: [new Address(USDC), new Address(WETH)]
      });

      sendDock({
        to: dockTx.to as `0x${string}`,
        data: dockTx.data as `0x${string}`,
        value: dockTx.value ? BigInt(dockTx.value.toString()) : 0n
      });

      if (dockSuccess) {
        setTxHash(dockData!);
        setStatus('Liquidity docked successfully');
      }
    } catch (error) {
      setStatus('Dock failed: ' + (error as Error).message);
    }
  };

  const handleTransferWETH = async () => {
    setStatus('Transferring WETH...');
    transferWETH({
      address: WETH,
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
      args: [recipientAddress, parseUnits('0.02', 18)]
    });
  };

  return (
    <div style={{ maxWidth: 800, margin: 'auto', padding: 32 }}>
      <h1>Aqua Protocol Frontend (Sepolia)</h1>
      <ConnectButton />
      {isConnected && (
        <div>
          <p>Connected: {address}</p>
          <div style={{ marginTop: 20 }}>
            <h2>Actions</h2>
            <button onClick={handleApproveTokens} disabled={approveWETHLoading || approveUSDCLoading}>
              Approve Tokens (WETH & USDC)
            </button>
            <button onClick={handleShipLiquidity} disabled={shipLoading} style={{ marginLeft: 10 }}>
              Ship Liquidity
            </button>
            <button onClick={handleApproveForSwap} style={{ marginLeft: 10 }}>
              Approve USDC for Swap
            </button>
            <button onClick={handleSwapLiquidity} disabled={swapLoading} style={{ marginLeft: 10 }}>
              Swap Liquidity
            </button>
            <button onClick={handleDockLiquidity} disabled={dockLoading} style={{ marginLeft: 10 }}>
              Dock Liquidity
            </button>
            <button onClick={handleTransferWETH} style={{ marginLeft: 10 }}>
              Transfer WETH
            </button>
          </div>
          <div style={{ marginTop: 20 }}>
            <b>Status:</b> {status}
            {txHash && (
              <div>
                <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noopener noreferrer">
                  View Transaction
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}