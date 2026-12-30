/**
 * Google Drive Image Utility
 *
 * Reads the image lists that scripts/generateAllImagesFromGoogleDrive.js writes to
 * public/api at build time. The browser never calls the Drive API, so the API key
 * is never published.
 */

/**
 * Load a pre-generated image list
 * @param {string} fileName - File in /api, e.g. 'store-images.json'
 * @returns {Promise<Array>} Array of image objects with {id, name, url}
 */
export const fetchImageList = async (fileName) => {
  const response = await fetch(`/api/${fileName}`, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Failed to load ${fileName}: ${response.status}`);
  }
  const images = await response.json();
  return images.map((image) => ({ ...image, url: normalizeGoogleDriveImageUrl(image.url) }));
};

/**
 * Convert Google Drive image URL to thumbnail format that works reliably
 * Handles different Google Drive URL formats and converts to thumbnail API format
 * @param {string} imageUrl - Google Drive image URL
 * @returns {string} Normalized thumbnail URL
 */
export const normalizeGoogleDriveImageUrl = (imageUrl) => {
  if (!imageUrl) return '';
  
  // If already a thumbnail URL, ensure it's in the correct format
  if (imageUrl.includes('drive.google.com/thumbnail')) {
    // Remove any query params that might cause issues (like authuser=0)
    const urlObj = new URL(imageUrl);
    // Keep only id and sz params, remove others
    return `https://drive.google.com/thumbnail?id=${urlObj.searchParams.get('id')}&sz=w800`;
  }
  
  let fileId = null;
  
  // Try to extract file ID from various formats:
  
  // 1. googleusercontent.com/d/FILE_ID format
  // Example: https://lh3.googleusercontent.com/d/1eddFlAvIn7PIKVXFb71cdlq__0w-tr8Q=w0?authuser=0
  // The file ID is everything after /d/ until =, ?, &, or end of string
  // File IDs can contain: letters, numbers, underscores, hyphens
  const dMatch = imageUrl.match(/googleusercontent\.com\/d\/([^=?&]+)/);
  if (dMatch) {
    fileId = dMatch[1];
  }
  
  // 2. drive.google.com/file/d/FILE_ID or /uc?id=FILE_ID format
  if (!fileId) {
    const fileMatch = imageUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) {
      fileId = fileMatch[1];
    }
  }
  
  // 3. URL with ?id= or &id= parameter
  if (!fileId) {
    const idMatch = imageUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idMatch) {
      fileId = idMatch[1];
    }
  }
  
  // 4. If image object has id property, use it directly (for cases where URL doesn't contain ID)
  // This will be handled by the caller if they pass the file ID separately
  
  if (fileId) {
    // Always use thumbnail format - this is more reliable and less prone to 429 errors
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
  }
  
  // If we can't extract file ID, return original (might already be a valid URL)
  console.warn('Could not extract file ID from URL:', imageUrl);
  return imageUrl;
};

/**
 * Generate product properties from Google Drive image
 * @param {Object} image - Image object with {id, name, url}
 * @param {string} category - Category name for ID generation
 * @returns {Object} Product object with {id, src, alt, caption}
 */
export const generateProductFromGoogleDriveImage = (image, category = '') => {
  const nameWithoutExtension = image.name.replace(/\.[^/.]+$/, ""); // Remove file extension
  
  // Remove numbered prefix if present (e.g., "01 - Bread.jpg" -> "Bread.jpg")
  const cleanName = nameWithoutExtension.replace(/^\d+\s*-\s*/, "");
  
  const id = `${category}-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  const src = normalizeGoogleDriveImageUrl(image.url);
  const alt = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const caption = cleanName;
  
  return { id, src, alt, caption };
};

/**
 * Generate store image properties from Google Drive image
 * @param {Object} image - Image object with {id, name, url}
 * @param {number} index - Index for ID generation
 * @returns {Object} Store image object with {id, src, alt, title, description}
 */
export const generateStoreImageFromGoogleDrive = (image, index) => {
  const nameWithoutExtension = image.name.replace(/\.[^/.]+$/, "");
  const cleanName = nameWithoutExtension.replace(/^\d+\s*[-_]*\s*/, ""); // Remove numbered prefix
  
  // Generate ID from filename
  const id = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const src = normalizeGoogleDriveImageUrl(image.url);
  const title = cleanName.replace(/[-_]/g, ' ').toUpperCase();
  const alt = title;
  const description = `${title} of Holly Valley store`;
  
  return { id, src, alt, title, description };
};

