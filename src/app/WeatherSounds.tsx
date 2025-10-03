"use client";

import React, { useEffect, useRef } from "react";

type WeatherType = "rain" | "snow" | "sunny" | "cloudy" | "stormy" | "windy" | "foggy";

type WeatherSoundsProps = {
  weatherType: WeatherType;
  intensity: "light" | "medium" | "heavy";
  isActive: boolean;
  volume: number;
};

export default function WeatherSounds({ weatherType, intensity, isActive, volume = 0.3 }: WeatherSoundsProps) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);
  const gainNodesRef = useRef<GainNode[]>([]);

  useEffect(() => {
    if (!isActive || volume === 0) {
      stopSounds();
      return;
    }

    // Initialize audio context
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const audioContext = audioContextRef.current;
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    createWeatherSounds();

    return () => {
      stopSounds();
    };
  }, [weatherType, intensity, isActive, volume]);

  const stopSounds = () => {
    oscillatorsRef.current.forEach(osc => {
      try {
        osc.stop();
      } catch (e) {
        // Oscillator already stopped
      }
    });
    oscillatorsRef.current = [];
    gainNodesRef.current = [];
  };

  const createWeatherSounds = () => {
    stopSounds();
    
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    const baseVolume = volume * (intensity === "heavy" ? 1 : intensity === "medium" ? 0.7 : 0.4);

    switch (weatherType) {
      case "rain":
        createRainSound(baseVolume);
        break;
      case "snow":
        createSnowSound(baseVolume);
        break;
      case "stormy":
        createStormSound(baseVolume);
        break;
      case "windy":
        createWindSound(baseVolume);
        break;
      case "foggy":
        createFogSound(baseVolume);
        break;
      case "sunny":
        createSunnySound(baseVolume);
        break;
      case "cloudy":
        createCloudySound(baseVolume);
        break;
    }
  };

  const createRainSound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Create multiple rain drops with different frequencies
    for (let i = 0; i < 3; i++) {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(200 + Math.random() * 100, audioContext.currentTime);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(vol * 0.1, audioContext.currentTime + 0.1);
      
      // Create rain drop pattern
      const createDrop = () => {
        const now = audioContext.currentTime;
        gainNode.gain.setValueAtTime(vol * 0.1, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        
        setTimeout(() => {
          if (isActive && weatherType === "rain") {
            createDrop();
          }
        }, Math.random() * 200 + 100);
      };
      
      oscillator.start();
      createDrop();
      
      oscillatorsRef.current.push(oscillator);
      gainNodesRef.current.push(gainNode);
    }
  };

  const createSnowSound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Gentle wind-like sound for snow
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol * 0.05, audioContext.currentTime + 0.5);
    
    oscillator.start();
    oscillatorsRef.current.push(oscillator);
    gainNodesRef.current.push(gainNode);
  };

  const createStormSound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Thunder rumble
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(60, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol * 0.2, audioContext.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 2);
    
    oscillator.start();
    oscillatorsRef.current.push(oscillator);
    gainNodesRef.current.push(gainNode);

    // Add rain sound
    createRainSound(vol * 0.8);
  };

  const createWindSound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Wind noise
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(80, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol * 0.15, audioContext.currentTime + 0.5);
    
    oscillator.start();
    oscillatorsRef.current.push(oscillator);
    gainNodesRef.current.push(gainNode);
  };

  const createFogSound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Very subtle ambient sound
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(120, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol * 0.03, audioContext.currentTime + 1);
    
    oscillator.start();
    oscillatorsRef.current.push(oscillator);
    gainNodesRef.current.push(gainNode);
  };

  const createSunnySound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Gentle birds chirping simulation
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol * 0.02, audioContext.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);
    
    oscillator.start();
    oscillatorsRef.current.push(oscillator);
    gainNodesRef.current.push(gainNode);
  };

  const createCloudySound = (vol: number) => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    // Subtle ambient sound
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol * 0.05, audioContext.currentTime + 0.5);
    
    oscillator.start();
    oscillatorsRef.current.push(oscillator);
    gainNodesRef.current.push(gainNode);
  };

  return null; // This component only handles audio, no visual output
}
