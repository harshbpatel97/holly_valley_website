import { useState, useEffect } from 'react';
import { fetchImageList, generateProductFromGoogleDriveImage } from '../utils/googleDriveImages';

// Image lists generated from Google Drive at build time (see scripts/generateAllImagesFromGoogleDrive.js)
const PRODUCT_IMAGE_FILES = {
  groceries: 'groceries-images.json',
  softdrinks: 'soft-drinks-images.json',
  icebags: 'ice-bags-images.json',
  frozenpizza: 'frozen-pizza-images.json',
  firewood: 'firewood-images.json',
  icecream: 'ice-cream-images.json'
};

// Product categories configuration
export const productCategories = {
  groceries: {
    id: 'groceries',
    title: 'Groceries',
    description: 'All the grocery items are available in single or combo pack depending on the type. Moreover, we do carry different brands of the items. For more information, visit the local store.',
    items: []
  },
  softdrinks: {
    id: 'softdrinks',
    title: 'Soft Drinks',
    description: 'We offer a wide variety of soft drinks, sodas, and beverages from popular brands. All beverages are available in different sizes and flavors.',
    items: []
  },
  icebags: {
    id: 'icebags',
    title: 'Ice Bags',
    description: 'We carry various sizes of ice bags for your convenience. Perfect for parties, events, or everyday use. Available in different quantities.',
    items: []
  },
  frozenpizza: {
    id: 'frozenpizza',
    title: 'Frozen Pizza',
    description: 'A selection of frozen pizzas from popular brands. Available in different sizes and flavors including cheese, pepperoni, and specialty varieties.',
    items: []
  },
  firewood: {
    id: 'firewood',
    title: 'Firewood Bundles',
    description: 'Quality firewood bundles for your fireplace, fire pit, or wood stove. Available in various sizes and quantities. Perfect for heating and outdoor activities.',
    items: []
  },
  icecream: {
    id: 'icecream',
    title: 'Ice Cream & Dippin Dots',
    description: 'We carry a wide variety of ice cream brands and frozen treats including Good Humor, Ben & Jerry\'s, Magnum, Talenti, Popsicle, Klondike, Breyers, Mars, Rich\'s Ice Cream, Dippin Dots, and many more. Available in different sizes and flavors. Perfect for hot days and sweet cravings.',
    items: []
  }
};

/**
 * Load images for a specific category
 * @param {string} categoryId - Category ID (groceries, softdrinks, etc.)
 * @returns {Promise<Array>} Array of product image objects, empty if the list is unavailable
 */
const loadCategoryImages = async (categoryId) => {
  try {
    const images = await fetchImageList(PRODUCT_IMAGE_FILES[categoryId]);
    return images.map(image => generateProductFromGoogleDriveImage(image, categoryId));
  } catch (error) {
    console.warn(`No image list for ${categoryId}:`, error.message);
    return [];
  }
};

/**
 * Hook to fetch all product images from Google Drive
 * @returns {Object} {categories, loading, error}
 */
export const useProductImages = () => {
  const [categories, setCategories] = useState(productCategories);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadAllProductImages = async () => {
      setLoading(true);
      setError(null);

      try {
        const categoryIds = Object.keys(productCategories);
        const updatedCategories = { ...productCategories };
        let totalImagesLoaded = 0;
        const errors = [];

        // Load images for each category
        for (const categoryId of categoryIds) {
          try {
            const images = await loadCategoryImages(categoryId);
            if (images.length > 0) {
              updatedCategories[categoryId].items = images;
              totalImagesLoaded += images.length;
            } else {
              console.warn(`⚠ No images loaded for ${categoryId}`);
            }
          } catch (err) {
            const errorMsg = `Failed to load ${categoryId}: ${err.message}`;
            console.error(errorMsg);
            errors.push(errorMsg);
          }
        }

        setCategories(updatedCategories);

        // Set error if no images were loaded at all
        if (totalImagesLoaded === 0) {
          setError('Product images are unavailable right now. Please try again later.');
        } else if (errors.length > 0) {
          // Some categories failed but others succeeded
          console.warn('Some categories failed to load:', errors);
        }
      } catch (err) {
        console.error('Error loading product images:', err);
        setError(err.message || 'Failed to load product images. Please check the browser console for details.');
      } finally {
        setLoading(false);
      }
    };

    loadAllProductImages();
  }, []);

  return { categories, loading, error };
};

/**
 * Function to refresh all product images (for manual refresh)
 */
export const refreshProductImages = async () => {
  try {
    const categoryIds = Object.keys(productCategories);

    for (const categoryId of categoryIds) {
      const images = await loadCategoryImages(categoryId);
      if (images.length > 0) {
        productCategories[categoryId].items = images;
      }
    }
  } catch (error) {
    console.error('Error refreshing product images:', error);
  }
};

/**
 * Helper function to get all product categories
 */
export const getAllProductCategories = () => {
  return Object.values(productCategories);
};

/**
 * Helper function to get a specific category
 */
export const getProductCategory = (categoryId) => {
  return productCategories[categoryId];
};

// Managing product images: add, rename or delete files in the Google Drive folder, then redeploy
// (the daily deploy also picks them up). Files are sorted by name, so prefixes like 01_ set the order.
// See README.md for the folder setup.
