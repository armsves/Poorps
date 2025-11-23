'use client';

import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import 'chartjs-adapter-date-fns';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import Head from 'next/head';
import styles from '../styles/Dex.module.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
);

// Mock data for PEPE price
const generateMockData = () => {
  const data = [];
  const now = new Date();
  for (let i = 99; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60000); // 1 minute intervals
    const basePrice = 0.000001; // Base PEPE price
    const volatility = 0.1;
    const price = basePrice * (1 + (Math.random() - 0.5) * volatility);
    data.push({
      x: time,
      y: price,
    });
  }
  return data;
};

const Dex: React.FC = () => {
  const [leverage, setLeverage] = useState<string>('5');
  const [amount, setAmount] = useState<string>('100');
  const [position, setPosition] = useState<'long' | 'short' | null>(null);
  const [pnl, setPnl] = useState<number>(0);
  const [chartData, setChartData] = useState(generateMockData());
  const [changePercent, setChangePercent] = useState<number>(((Math.random() - 0.5) * 20));

  // Update chart data every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setChartData(prevData => {
        const newData = [...prevData.slice(1)];
        const lastPrice = newData[newData.length - 1].y;
        const volatility = 0.05;
        const newPrice = lastPrice * (1 + (Math.random() - 0.5) * volatility);
        newData.push({
          x: new Date(),
          y: newPrice,
        });
        return newData;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'PEPE/USDC Price Chart',
        color: '#00ffff',
        font: {
          size: 16,
          family: 'Orbitron',
        },
      },
    },
    scales: {
      x: {
        type: 'time' as const,
        time: {
          unit: 'minute' as const,
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
        },
        ticks: {
          color: '#ffffff',
        },
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
        },
        ticks: {
          color: '#ffffff',
          callback: function(value: any) {
            return '$' + value.toFixed(7);
          },
        },
      },
    },
    elements: {
      point: {
        radius: 0,
      },
      line: {
        borderColor: '#ff0080',
        borderWidth: 2,
      },
    },
  };

  const data = {
    datasets: [
      {
        label: 'PEPE Price',
        data: chartData,
        borderColor: '#ff0080',
        backgroundColor: 'rgba(255, 0, 128, 0.1)',
        fill: true,
      },
    ],
  };

  const handlePosition = (type: 'long' | 'short') => {
    setPosition(type);
    // Mock PnL calculation
    const mockPnl = (Math.random() - 0.5) * 50;
    setPnl(mockPnl);
  };

  return (
    <div className={styles.container}>
      <Head>
        <title>poorps DEX - PEPE Perpetuals</title>
        <meta name="description" content="Trade PEPE perpetuals on poorps DEX" />
      </Head>

      <header className={styles.header}>
        <div className={styles.logo}>
          <h1>poorps DEX</h1>
          <span>Shitcoin Perpetuals</span>
        </div>
        <ConnectButton />
      </header>

      <main className={styles.main}>
        <div className={styles.chartSection}>
          <div className={styles.chartContainer}>
            <Line options={chartOptions} data={data} />
          </div>
        </div>

        <div className={styles.tradingPanel}>
          <div className={styles.card}>
            <h2>PEPE Perpetual Futures</h2>
            <div className={styles.priceInfo}>
              <div className={styles.price}>
                <span className={styles.label}>Current Price:</span>
                <span className={styles.value}>${chartData[chartData.length - 1]?.y.toFixed(7)}</span>
              </div>
              <div className={styles.change}>
                <span className={styles.label}>24h Change:</span>
                <span className={styles.value} style={{ color: changePercent >= 0 ? '#00ff00' : '#ff0000' }}>
                  {changePercent.toFixed(2)}%
                </span>
              </div>
            </div>

            <div className={styles.form}>
              <div className={styles.inputGroup}>
                <label>Leverage</label>
                <select value={leverage} onChange={(e) => setLeverage(e.target.value)}>
                  <option value="1">1x</option>
                  <option value="2">2x</option>
                  <option value="5">5x</option>
                  <option value="10">10x</option>
                  <option value="20">20x</option>
                  <option value="50">50x</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label>Amount (USDC)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="100"
                />
              </div>

              <div className={styles.positionButtons}>
                <button
                  className={`${styles.button} ${styles.long}`}
                  onClick={() => handlePosition('long')}
                >
                  Long {leverage}x
                </button>
                <button
                  className={`${styles.button} ${styles.short}`}
                  onClick={() => handlePosition('short')}
                >
                  Short {leverage}x
                </button>
              </div>
            </div>

            {position && (
              <div className={styles.positionInfo}>
                <h3>Current Position</h3>
                <div className={styles.positionDetails}>
                  <span>Type: <strong style={{ color: position === 'long' ? '#00ff00' : '#ff0000' }}>{position.toUpperCase()}</strong></span>
                  <span>Leverage: {leverage}x</span>
                  <span>Amount: ${amount}</span>
                  <span>PnL: <strong style={{ color: pnl >= 0 ? '#00ff00' : '#ff0000' }}>${pnl.toFixed(2)}</strong></span>
                </div>
              </div>
            )}
          </div>

          <div className={styles.card}>
            <h3>Market Stats</h3>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.label}>24h Volume</span>
                <span className={styles.value}>$2.4M</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.label}>Open Interest</span>
                <span className={styles.value}>$1.8M</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.label}>Funding Rate</span>
                <span className={styles.value}>0.01%</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dex;