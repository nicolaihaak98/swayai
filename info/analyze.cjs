const fs = require('fs');
const data = JSON.parse(fs.readFileSync('/Users/dave/playground/SwayAI/info/SwayBaseProject.swayproj.json', 'utf8'));

console.log('=== SWAY PROJECT STRUCTURE ===\n');
console.log('Banks:', data.banks.length);

for (let bi = 0; bi < data.banks.length; bi++) {
  const bank = data.banks[bi];
  console.log(`\n--- Bank ${bi + 1} (${bank.presets.length} presets) ---`);

  for (const preset of bank.presets) {
    console.log(`  ${preset.name}: ${preset.playableLayout.regions} regions, ${preset.playableLayout.dimensions.join('x')} grid`);

    // Check for CC assignments
    let hasCCs = false;
    for (const region of preset.playableLayout.regionOptions) {
      if (region.modX[0] > -1 || region.modY[0] > -1) {
        hasCCs = true;
        break;
      }
    }
    if (hasCCs) {
      console.log(`    ^ Has CC modulation assignments`);
    }
  }
}

// Show a detailed example of a region with CCs
console.log('\n\n=== EXAMPLE: REGION WITH CC ASSIGNMENTS ===\n');

for (const bank of data.banks) {
  for (const preset of bank.presets) {
    for (let i = 0; i < preset.playableLayout.regionOptions.length; i++) {
      const region = preset.playableLayout.regionOptions[i];
      if (region.modX[0] > -1 || region.modY[0] > -1) {
        console.log(`Preset: ${preset.name}, Region ${i}`);
        console.log(`Mode: ${region.baseMode}`);
        console.log(`Physical bounds: X(${region.xMin}-${region.xMax}), Y(${region.yMin}-${region.yMax})`);
        console.log(`modX CC: ${JSON.stringify(region.modX)} on channels ${JSON.stringify(region.channelX)}`);
        console.log(`modY CC: ${JSON.stringify(region.modY)} on channels ${JSON.stringify(region.channelY)}`);
        console.log(`Vibrato CC: ${region.vibratoCc}`);
        console.log(`Pulse CC: ${region.pulseCc}`);
        console.log(`LED range: ${region.ledNumStart}-${region.ledNumEnd}`);
        console.log(`Colors: RGB(${region.fromColor.red},${region.fromColor.green},${region.fromColor.blue}) -> RGB(${region.toColor.red},${region.toColor.green},${region.toColor.blue})`);
        console.log('');
        break;
      }
    }
  }
}

// Show region option schema
console.log('\n=== REGION OPTION SCHEMA ===\n');
const sampleRegion = data.banks[0].presets[0].playableLayout.regionOptions[0];
console.log('Fields:', Object.keys(sampleRegion).join(', '));
