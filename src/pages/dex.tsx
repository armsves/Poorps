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

import dynamic from 'next/dynamic';

const Dex = dynamic(() => import('../components/Dex'), {
  ssr: false,
  loading: () => <div>Loading...</div>,
});

export default Dex;