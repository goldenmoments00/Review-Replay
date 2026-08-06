const fs = require('fs');
const path = require('path');

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;
  
  if (filePath.endsWith('layout.tsx')) {
    content = content.replace(/antialiased dark/g, 'antialiased');
    content = content.replace(/theme="dark"/g, 'theme="light"');
  }

  content = content.replace(/bg-black text-white/g, 'bg-background text-foreground');
  content = content.replace(/bg-black\/\d+/g, 'bg-card');
  content = content.replace(/bg-black/g, 'bg-background');
  content = content.replace(/border-white\/10/g, 'border-border');
  content = content.replace(/border-white\/20/g, 'border-border');
  content = content.replace(/border-white\/5/g, 'border-border');
  content = content.replace(/text-white\/90/g, 'text-foreground/90');
  content = content.replace(/text-white\/80/g, 'text-foreground/80');
  content = content.replace(/text-white\/40/g, 'text-muted-foreground');
  content = content.replace(/text-white\/20/g, 'text-muted-foreground/30');
  content = content.replace(/text-white/g, 'text-foreground');
  content = content.replace(/bg-white\/5/g, 'bg-muted');

  if (content !== original) {
    fs.writeFileSync(filePath, content);
    console.log('Updated ' + filePath);
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      replaceInFile(fullPath);
    }
  }
}

walkDir('./src/app');
