const fs = require('fs');
const path = require('path');
const config = require('../config/config.json');

// =============================================================================
// CONFIGURATION
// =============================================================================

const OUTPUT_DIR = path.join(__dirname, '../src/0-gen-settings');
const VSCODE_DIR = path.join(__dirname, '../.vscode');

[OUTPUT_DIR, VSCODE_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

/**
 * Convertit px en rem
 * @param {string|number} value - Valeur à convertir
 * @returns {string} - Valeur en rem ou valeur originale
 */
const toRem = (value) => {
  if (typeof value === 'string' && value.endsWith('px')) {
    const px = parseInt(value);
    return px === 0 ? '0' : `${px / config.settings.basePixel}rem`;
  }
  return value;
};

/**
 * Détermine le type CSS d'une valeur pour VS Code
 * @param {string} category - Catégorie du token (colors, spacing, etc.)
 * @returns {string} - Type CSS (<color>, <length>, etc.)
 */
const getCSSType = (category) => {
  const typeMap = {
    colors: '<color>',
    spacing: '<length>',
    fontSize: '<length>',
    radius: '<length>',
    fontWeight: '<number>',
    shadow: '<shadow>'
  };
  return typeMap[category] || '<string>';
};

// =============================================================================
//  GÉNÉRATION DES VARIABLES CSS
// =============================================================================

console.log('\nGénération des variables CSS...');

let variablesContent = `/* ============================================
   Variables CSS générées automatiquement
   Source: config/config.json
   NE PAS modifier manuellement ce fichier
   ============================================ */\n\n:root {\n`;

let variableCount = 0;

for (const [category, tokens] of Object.entries(config.tokens)) {
  variablesContent += `\n  /* ${category.charAt(0).toUpperCase() + category.slice(1)} */\n`;

  for (const [key, value] of Object.entries(tokens)) {
    const varName = `--${category}-${key}`;
    const varValue = toRem(value);
    variablesContent += `  ${varName}: ${varValue};\n`;
    variableCount++;
  }
}

variablesContent += '}\n';

// Écrire variables.css
fs.writeFileSync(
  path.join(OUTPUT_DIR, 'variables.css'),
  variablesContent
);

console.log(`${variableCount} variables générées → variables.css`);

// =============================================================================
// GÉNÉRATION DES UTILITIES
// =============================================================================

console.log('\nGénération des utilities...');

let utilitiesContent = `/* ============================================
   Classes utilitaires générées automatiquement
   Source: config/config.json
   NE PAS modifier manuellement ce fichier
   ============================================ */\n\n`;

let utilityCount = 0;
let warnings = [];

config.utilities.forEach(util => {
  utilitiesContent += `/* ${util.property} */\n`;

  util.values.forEach(key => {
    let valueStr;

    if (util.fromToken) {
      // Vérifier que le token existe
      if (config.tokens[util.fromToken] && config.tokens[util.fromToken][key]) {
        valueStr = `var(--${util.fromToken}-${key})`;
      } else {
        const warning = `Token '${key}' introuvable dans '${util.fromToken}' pour .${util.prefix}-${key}`;
        warnings.push(warning);
        return; // Skip cette utility
      }
    } else {
      // Valeur littérale
      valueStr = key;
    }

    utilitiesContent += `.${util.prefix}-${key} { ${util.property}: ${valueStr}; }\n`;
    utilityCount++;
  });

  utilitiesContent += '\n';
});

// Écrire utilities.css
fs.writeFileSync(
  path.join(OUTPUT_DIR, 'utilities.css'),
  utilitiesContent
);

console.log(`${utilityCount} utilities générées → utilities.css`);

// Afficher les warnings
if (warnings.length > 0) {
  console.log('\nAvertissements:');
  warnings.forEach(w => console.log(`   - ${w}`));
}

// =============================================================================
// GÉNÉRATION DES DÉFINITIONS VS CODE
// =============================================================================
console.log('\nGénération des définitions VS Code...');

const cssDefinitions = {
  version: 1.1,
  properties: []
};

// Générer les définitions de custom properties
for (const [category, tokens] of Object.entries(config.tokens)) {
  for (const [key, value] of Object.entries(tokens)) {
    const varName = `--${category}-${key}`;
    const varValue = toRem(value);

    cssDefinitions.properties.push({
      name: varName,
      description: `${category}: ${varValue}`,
      syntax: getCSSType(category)
    });
  }
}

// Écrire css-custom-data.json
fs.writeFileSync(
  path.join(VSCODE_DIR, 'css-custom-data.json'),
  JSON.stringify(cssDefinitions, null, 2)
);

console.log(`${cssDefinitions.properties.length} définitions générées → .vscode/css-custom-data.json`);

// =============================================================================
// RÉSUMÉ FINAL
// =============================================================================

console.log('\n' + '='.repeat(50));
console.log('🎉 Build terminé avec succès !');
console.log('='.repeat(50));
console.log(`📦 Variables:   ${variableCount}`);
console.log(`🔧 Utilities:   ${utilityCount}`);
console.log(`💡 Définitions: ${cssDefinitions.properties.length}`);
console.log('='.repeat(50) + '\n');
