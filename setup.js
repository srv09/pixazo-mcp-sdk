#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { homedir, platform } from 'os';
import { join } from 'path';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  console.log('🚀 Pixazo MCP Server Setup');
  console.log('==========================\n');

  // Check if Node.js is installed
  try {
    execSync('node --version', { stdio: 'pipe' });
  } catch (error) {
    console.error('❌ Node.js is not installed. Please install Node.js 18+ first.');
    process.exit(1);
  }

  // Check if npm is installed
  try {
    execSync('npm --version', { stdio: 'pipe' });
  } catch (error) {
    console.error('❌ npm is not installed. Please install npm first.');
    process.exit(1);
  }

  console.log('✅ Node.js and npm detected\n');

  // Install the package globally
  console.log('📦 Installing Pixazo MCP Server...');
  try {
    execSync('npm install -g pixazo-mcp-sdk', { stdio: 'inherit' });
    console.log('✅ Pixazo MCP Server installed successfully\n');
  } catch (error) {
    console.error('❌ Failed to install Pixazo MCP Server');
    console.log('You can try installing manually: npm install -g pixazo-mcp-sdk');
    process.exit(1);
  }

  // Get API key
  const apiKey = await ask('🔑 Enter your Pixazo API key (get one at https://api-console.pixazo.ai/api_keys): ');
  if (!apiKey.trim()) {
    console.error('❌ API key is required');
    process.exit(1);
  }

  // Determine config file location
  let configPath;
  if (platform() === 'darwin') {
    configPath = join(homedir(), 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
  } else if (platform() === 'win32') {
    configPath = join(homedir(), 'AppData', 'Roaming', 'Claude', 'claude_desktop_config.json');
  } else {
    console.log('⚠️  Unsupported platform. Please configure Claude Desktop manually.');
    console.log('Add this to your claude_desktop_config.json:');
    console.log(JSON.stringify({
      mcpServers: {
        pixazo: {
          command: 'npx',
          args: ['-y', 'pixazo-mcp-sdk'],
          env: {
            PIXAZO_API_KEY: apiKey.trim()
          }
        }
      }
    }, null, 2));
    rl.close();
    return;
  }

  // Read existing config or create new one
  let config = { mcpServers: {} };
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, 'utf8'));
      if (!config.mcpServers) config.mcpServers = {};
    } catch (error) {
      console.log('⚠️  Could not read existing config, creating new one');
    }
  }

  // Add Pixazo server
  config.mcpServers.pixazo = {
    command: 'npx',
    args: ['-y', 'pixazo-mcp-sdk'],
    env: {
      PIXAZO_API_KEY: apiKey.trim()
    }
  };

  // Write config
  try {
    writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log(`✅ Configuration saved to: ${configPath}\n`);
  } catch (error) {
    console.error('❌ Failed to save configuration');
    console.log('Please manually add this to your claude_desktop_config.json:');
    console.log(JSON.stringify(config.mcpServers.pixazo, null, 2));
    rl.close();
    return;
  }

  console.log('🎉 Setup complete!');
  console.log('\n📋 Next steps:');
  console.log('1. Restart Claude Desktop');
  console.log('2. Pixazo tools will be available in Claude');
  console.log('\n💡 Try asking: "Generate an image of a sunset using Flux Pro"');

  rl.close();
}

main().catch((error) => {
  console.error('❌ Setup failed:', error.message || error);
  process.exit(1);
});</content>
<parameter name="filePath">/Users/subhash/Documents/AppyPie_Project/pixazo-gitbut-api-code/pixazo-mcp/setup.js