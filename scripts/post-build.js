const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

function postBuild() {
  const distDir = path.join(__dirname, '../dist-electron');
  const publicUpdatesDir = path.join(__dirname, '../public/updates');
  
  console.log('🔧 Starting post-build process...');
  console.log(`📁 Source directory: ${distDir}`);
  console.log(`📁 Target directory: ${publicUpdatesDir}`);
  console.log('');
  
  try {
    // Step 1: Validate source directory
    console.log('📋 Step 1: Validating source directory...');
    if (!fs.existsSync(distDir)) {
      console.error('❌ dist-electron directory not found');
      console.error(`Expected path: ${distDir}`);
      console.error('Make sure you ran "npm run build" first');
      process.exit(1);
    }
    console.log('✅ dist-electron directory exists');
    
    // Step 2: List all files in dist-electron
    console.log('');
    console.log('📋 Step 2: Scanning dist-electron directory...');
    const allFiles = fs.readdirSync(distDir);
    console.log(`📁 Found ${allFiles.length} files/directories:`);
    allFiles.forEach(file => {
      const filePath = path.join(distDir, file);
      const stats = fs.statSync(filePath);
      const size = stats.isFile() ? `(${stats.size} bytes)` : '(directory)';
      console.log(`   ${file} ${size}`);
    });
    
    // Step 3: Find .exe files
    console.log('');
    console.log('📋 Step 3: Looking for .exe files...');
    const exeFiles = allFiles.filter(file => file.endsWith('.exe'));
    
    if (exeFiles.length === 0) {
      console.error('❌ No .exe files found in dist-electron/');
      console.error('Available files:', allFiles.join(', '));
      console.error('');
      console.error('Possible causes:');
      console.error('  - Build failed or incomplete');
      console.error('  - electron-builder did not generate installer');
      console.error('  - Files are in a different location');
      process.exit(1);
    }
    
    if (exeFiles.length > 1) {
      console.warn('⚠️  Multiple .exe files found:');
      exeFiles.forEach(file => console.warn(`   ${file}`));
      console.warn('Using the first one found...');
    }
    
    const exeFile = exeFiles[0];
    console.log(`✅ Found installer: ${exeFile}`);
    
    // Step 4: Create .bin filename
    console.log('');
    console.log('📋 Step 4: Preparing .bin filename...');
    const binFile = exeFile.replace('.exe', '.bin');
    const exePath = path.join(distDir, exeFile);
    const binPath = path.join(distDir, binFile);
    const publicBinPath = path.join(publicUpdatesDir, binFile);
    
    console.log(`🔄 Will rename: ${exeFile} → ${binFile}`);
    console.log(`📁 Source: ${exePath}`);
    console.log(`📁 Target: ${binPath}`);
    console.log(`📁 Public: ${publicBinPath}`);
    
    // Step 5: Create public/updates directory
    console.log('');
    console.log('📋 Step 5: Ensuring public/updates directory exists...');
    if (!fs.existsSync(publicUpdatesDir)) {
      fs.mkdirSync(publicUpdatesDir, { recursive: true });
      console.log('✅ Created public/updates directory');
    } else {
      console.log('✅ public/updates directory already exists');
    }
    
    // Step 6: Rename .exe to .bin
    console.log('');
    console.log('📋 Step 6: Renaming .exe to .bin...');
    
    // Check if .bin already exists (in case of re-run)
    if (fs.existsSync(binPath)) {
      console.log('⚠️  .bin file already exists, removing old version...');
      fs.unlinkSync(binPath);
    }
    
    // Rename .exe to .bin
    fs.renameSync(exePath, binPath);
    console.log(`✅ Successfully renamed ${exeFile} to ${binFile}`);
    
    // Verify the rename worked
    if (!fs.existsSync(binPath)) {
      console.error('❌ Rename failed - .bin file not found');
      process.exit(1);
    }
    
    const initialBinStats = fs.statSync(binPath);
    console.log(`✅ .bin file size: ${initialBinStats.size} bytes`);
    
    // Step 7: Copy .bin to public/updates
    console.log('');
    console.log('📋 Step 7: Copying .bin file to public/updates...');
    
    // Remove old copy if it exists
    if (fs.existsSync(publicBinPath)) {
      console.log('⚠️  Removing old copy in public/updates...');
      fs.unlinkSync(publicBinPath);
    }
    
    fs.copyFileSync(binPath, publicBinPath);
    console.log(`✅ Copied ${binFile} to public/updates/`);
    
    // Step 8: Process latest.yml
    console.log('');
    console.log('📋 Step 8: Processing latest.yml...');
    const latestYmlPath = path.join(distDir, 'latest.yml');
    
    if (!fs.existsSync(latestYmlPath)) {
      console.error('❌ latest.yml not found in dist-electron/');
      console.error(`Expected path: ${latestYmlPath}`);
      console.error('This file is required for electron-updater');
      process.exit(1);
    }
    
    console.log('📝 Reading latest.yml...');
    const latestYmlContent = fs.readFileSync(latestYmlPath, 'utf8');
    console.log(`📄 File size: ${latestYmlContent.length} characters`);
    
    let latestYml;
    try {
      latestYml = yaml.load(latestYmlContent);
      console.log('✅ Successfully parsed latest.yml');
    } catch (parseError) {
      console.error('❌ Failed to parse latest.yml:');
      console.error(`   Error: ${parseError.message}`);
      process.exit(1);
    }
    
    // Log original content
    console.log('');
    console.log('📋 Original latest.yml content:');
    console.log(`   version: ${latestYml.version || 'not set'}`);
    console.log(`   path: ${latestYml.path || 'not set'}`);
    console.log(`   url: ${latestYml.url || 'not set'}`);
    if (latestYml.files) {
      console.log(`   files: ${latestYml.files.length} entries`);
    }
    
    // Step 9: Update latest.yml with .bin references
    console.log('');
    console.log('📋 Step 9: Updating latest.yml with .bin references...');
    
    let changesMade = false;
    
    // Update path
    if (latestYml.path) {
      const oldPath = latestYml.path;
      if (oldPath.includes('.exe')) {
        latestYml.path = oldPath.replace('.exe', '.bin');
        console.log(`   path: "${oldPath}" → "${latestYml.path}"`);
        changesMade = true;
      } else {
        console.log(`   path: "${oldPath}" (no .exe found, skipping)`);
      }
    }
    
    // Update url
    if (latestYml.url) {
      const oldUrl = latestYml.url;
      if (oldUrl.includes('.exe')) {
        latestYml.url = oldUrl.replace('.exe', '.bin');
        console.log(`   url: "${oldUrl}" → "${latestYml.url}"`);
        changesMade = true;
      } else {
        console.log(`   url: "${oldUrl}" (no .exe found, skipping)`);
      }
    }
    
    // Update files array
    if (latestYml.files && Array.isArray(latestYml.files)) {
      console.log('   files: Processing array...');
      latestYml.files = latestYml.files.map((file, index) => {
        if (typeof file === 'string') {
          const oldFile = file;
          if (oldFile.includes('.exe')) {
            const newFile = oldFile.replace('.exe', '.bin');
            console.log(`     [${index}] "${oldFile}" → "${newFile}"`);
            changesMade = true;
            return newFile;
          } else {
            console.log(`     [${index}] "${oldFile}" (no .exe found, keeping)`);
            return oldFile;
          }
        }
        
        if (typeof file === 'object') {
          let fileChanged = false;
          const newFile = { ...file };
          
          if (file.url && file.url.includes('.exe')) {
            const oldUrl = file.url;
            newFile.url = oldUrl.replace('.exe', '.bin');
            console.log(`     [${index}] url: "${oldUrl}" → "${newFile.url}"`);
            fileChanged = true;
          }
          
          if (file.path && file.path.includes('.exe')) {
            const oldPath = file.path;
            newFile.path = oldPath.replace('.exe', '.bin');
            console.log(`     [${index}] path: "${oldPath}" → "${newFile.path}"`);
            fileChanged = true;
          }
          
          if (fileChanged) {
            changesMade = true;
          }
          
          return newFile;
        }
        
        return file;
      });
    }
    
    if (!changesMade) {
      console.log('⚠️  No .exe references found in latest.yml');
      console.log('   This might be normal if the file was already processed');
    }
    
    // Step 10: Write updated latest.yml
    console.log('');
    console.log('📋 Step 10: Writing updated latest.yml...');
    
    let updatedYmlContent;
    try {
      updatedYmlContent = yaml.dump(latestYml);
      console.log(`✅ Generated updated YAML (${updatedYmlContent.length} characters)`);
    } catch (dumpError) {
      console.error('❌ Failed to generate YAML:');
      console.error(`   Error: ${dumpError.message}`);
      process.exit(1);
    }
    
    // Write to dist-electron
    fs.writeFileSync(latestYmlPath, updatedYmlContent);
    console.log('✅ Updated latest.yml in dist-electron/');
    
    // Step 11: Copy latest.yml to public/updates
    console.log('');
    console.log('📋 Step 11: Copying latest.yml to public/updates...');
    
    const publicLatestYmlPath = path.join(publicUpdatesDir, 'latest.yml');
    
    // Remove old copy if it exists
    if (fs.existsSync(publicLatestYmlPath)) {
      console.log('⚠️  Removing old latest.yml in public/updates...');
      fs.unlinkSync(publicLatestYmlPath);
    }
    
    fs.copyFileSync(latestYmlPath, publicLatestYmlPath);
    console.log('✅ Copied latest.yml to public/updates/');
    
    // Step 12: Final verification
    console.log('');
    console.log('📋 Step 12: Final verification...');
    
    const publicFiles = fs.readdirSync(publicUpdatesDir);
    console.log(`📁 Files in public/updates: ${publicFiles.join(', ')}`);
    
    // Check required files
    const hasBinFile = publicFiles.includes(binFile);
    const hasYmlFile = publicFiles.includes('latest.yml');
    
    if (!hasBinFile) {
      console.error(`❌ ${binFile} not found in public/updates/`);
      process.exit(1);
    }
    
    if (!hasYmlFile) {
      console.error('❌ latest.yml not found in public/updates/');
      process.exit(1);
    }
    
    // Check file sizes
    const binStats = fs.statSync(publicBinPath);
    const ymlStats = fs.statSync(publicLatestYmlPath);
    
    console.log(`✅ ${binFile}: ${binStats.size} bytes`);
    console.log(`✅ latest.yml: ${ymlStats.size} bytes`);
    
    // Step 13: Success summary
    console.log('');
    console.log('🎉 Post-build process completed successfully!');
    console.log('');
    console.log('📋 Files ready for deployment:');
    console.log(`   📦 ${binFile} (${binStats.size} bytes)`);
    console.log(`   📄 latest.yml (${ymlStats.size} bytes)`);
    console.log('');
    console.log('🚀 Next steps:');
    console.log('   1. firebase deploy');
    console.log('   2. Or run: npm run deploy (automatic)');
    console.log('');
    console.log('💡 Update URL will be:');
    console.log(`   https://satnice-kaca.web.app/updates/${binFile}`);
    console.log('');
    
  } catch (error) {
    console.error('');
    console.error('❌ Post-build process failed:');
    console.error(`   Error: ${error.message}`);
    console.error(`   Type: ${error.constructor.name}`);
    console.error(`   Stack: ${error.stack}`);
    console.error('');
    console.error('🔧 Troubleshooting:');
    console.error('   - Make sure you ran "npm run build" first');
    console.error('   - Check that electron-builder completed successfully');
    console.error('   - Verify dist-electron/ directory exists');
    console.error('   - Ensure you have write permissions');
    process.exit(1);
  }
}

// Run the post-build process
postBuild(); 