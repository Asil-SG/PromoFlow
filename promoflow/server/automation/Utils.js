/**
 * Parses spin syntax like {Hi|Hello|Hey} and returns a random variation.
 */
export function parseSpinSyntax(text) {
  if (!text) return '';
  
  let result = text;
  const spinRegex = /\{([^{}]+)\}/g;
  
  let match;
  while ((match = spinRegex.exec(result)) !== null) {
    const options = match[1].split('|');
    const randomOption = options[Math.floor(Math.random() * options.length)];
    result = result.replace(match[0], randomOption);
    // Reset regex index because the string length changed
    spinRegex.lastIndex = 0;
  }
  
  return result;
}

/**
 * Generates a randomized delay between min and max seconds.
 */
export function getRandomDelay(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min) * 1000;
}

/**
 * Sleep function for async/await.
 */
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
