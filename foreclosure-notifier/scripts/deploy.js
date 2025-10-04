#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting deployment to Synology DS224+...');

// Check if .env file exists
if (!fs.existsSync('.env')) {
    console.error('❌ .env file not found. Please copy env.example to .env and configure it.');
    process.exit(1);
}

// Check if we're in the right directory
if (!fs.existsSync('package.json')) {
    console.error('❌ package.json not found. Please run this script from the project root.');
    process.exit(1);
}

try {
    console.log('📦 Installing dependencies...');
    execSync('npm install --production', { stdio: 'inherit' });
    
    console.log('✅ Dependencies installed successfully');
    
    console.log('🔧 Creating necessary directories...');
    const dirs = ['data', 'logs'];
    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log(`📁 Created directory: ${dir}`);
        }
    });
    
    console.log('🎯 Deployment completed successfully!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Configure your .env file with your settings');
    console.log('2. Test the application: node src/index.js');
    console.log('3. Set up as a service with PM2:');
    console.log('   npm install -g pm2');
    console.log('   pm2 start src/index.js --name foreclosure-notifier');
    console.log('   pm2 save');
    console.log('   pm2 startup');
    
} catch (error) {
    console.error('❌ Deployment failed:', error.message);
    process.exit(1);
}


