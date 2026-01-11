/**
 * Asset Generator for Intent Bridge
 *
 * Run with: node generate-assets.js
 *
 * This generates the required app icons and splash screens.
 * For production, replace with professionally designed assets.
 */

const fs = require('fs');
const path = require('path');

// Brand colors from theme
const colors = {
  primary: '#6366F1',      // Indigo - machine intelligence
  secondary: '#8B5CF6',    // Purple - synthesis
  accent: '#EC4899',       // Pink - human touch
  background: '#16213E',   // Deep space blue
  ring: '#22D3EE',         // Cyan - alignment glow
};

// Generate a simple SVG icon
function generateIconSVG(size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${colors.primary};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${colors.secondary};stop-opacity:1" />
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="${size}" height="${size}" fill="${colors.background}"/>

  <!-- Outer alignment ring -->
  <circle cx="${size/2}" cy="${size/2}" r="${size * 0.38}"
          fill="none" stroke="${colors.ring}" stroke-width="${size * 0.02}"
          opacity="0.6" filter="url(#glow)"/>

  <!-- Inner circle with gradient -->
  <circle cx="${size/2}" cy="${size/2}" r="${size * 0.28}" fill="url(#grad)"/>

  <!-- Bridge symbol - two arcs meeting -->
  <path d="M ${size * 0.3} ${size * 0.5}
           Q ${size * 0.5} ${size * 0.35} ${size * 0.7} ${size * 0.5}"
        fill="none" stroke="white" stroke-width="${size * 0.03}" stroke-linecap="round"/>
  <path d="M ${size * 0.3} ${size * 0.5}
           Q ${size * 0.5} ${size * 0.65} ${size * 0.7} ${size * 0.5}"
        fill="none" stroke="${colors.accent}" stroke-width="${size * 0.03}" stroke-linecap="round"/>

  <!-- Center connection point -->
  <circle cx="${size/2}" cy="${size/2}" r="${size * 0.04}" fill="white"/>
</svg>`;
}

// Generate splash screen SVG
function generateSplashSVG(width, height) {
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1a1a2e;stop-opacity:1" />
      <stop offset="100%" style="stop-color:${colors.background};stop-opacity:1" />
    </linearGradient>
    <linearGradient id="iconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${colors.primary};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${colors.secondary};stop-opacity:1" />
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>

  <!-- Decorative rings -->
  <circle cx="${width/2}" cy="${height * 0.4}" r="200"
          fill="none" stroke="${colors.ring}" stroke-width="2" opacity="0.2"/>
  <circle cx="${width/2}" cy="${height * 0.4}" r="250"
          fill="none" stroke="${colors.ring}" stroke-width="1" opacity="0.1"/>

  <!-- Logo area -->
  <g transform="translate(${width/2 - 80}, ${height * 0.4 - 80})">
    <!-- Outer ring -->
    <circle cx="80" cy="80" r="70"
            fill="none" stroke="${colors.ring}" stroke-width="3"
            opacity="0.8" filter="url(#glow)"/>

    <!-- Inner circle -->
    <circle cx="80" cy="80" r="50" fill="url(#iconGrad)"/>

    <!-- Bridge symbol -->
    <path d="M 45 80 Q 80 55 115 80"
          fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>
    <path d="M 45 80 Q 80 105 115 80"
          fill="none" stroke="${colors.accent}" stroke-width="5" stroke-linecap="round"/>

    <!-- Center point -->
    <circle cx="80" cy="80" r="6" fill="white"/>
  </g>

  <!-- Text -->
  <text x="${width/2}" y="${height * 0.62}"
        font-family="system-ui, -apple-system, sans-serif"
        font-size="32" font-weight="bold" fill="white" text-anchor="middle">
    Intent Bridge
  </text>
  <text x="${width/2}" y="${height * 0.68}"
        font-family="system-ui, -apple-system, sans-serif"
        font-size="14" fill="#888888" text-anchor="middle">
    Human-Machine Co-Evolution
  </text>
</svg>`;
}

// For Expo/React Native, we need PNG files
// This script generates SVG templates that can be converted
console.log('Intent Bridge Asset Generator');
console.log('============================');
console.log('');
console.log('Generated SVG templates for:');
console.log('- icon.svg (1024x1024)');
console.log('- splash.svg (1284x2778)');
console.log('- adaptive-icon.svg (1024x1024)');
console.log('');
console.log('To convert to PNG, use tools like:');
console.log('- sharp: npx sharp -i icon.svg -o icon.png');
console.log('- Inkscape: inkscape icon.svg -o icon.png');
console.log('- Online converters');
console.log('');

// Write SVG files
fs.writeFileSync(path.join(__dirname, 'icon.svg'), generateIconSVG(1024));
fs.writeFileSync(path.join(__dirname, 'adaptive-icon.svg'), generateIconSVG(1024));
fs.writeFileSync(path.join(__dirname, 'splash.svg'), generateSplashSVG(1284, 2778));
fs.writeFileSync(path.join(__dirname, 'favicon.svg'), generateIconSVG(48));

console.log('SVG files written successfully!');
console.log('');
console.log('Next steps for App Store submission:');
console.log('1. Convert SVGs to PNG format');
console.log('2. Create icon.png (1024x1024)');
console.log('3. Create splash.png (1284x2778)');
console.log('4. Create adaptive-icon.png (1024x1024)');
console.log('5. Create favicon.png (48x48)');
