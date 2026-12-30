import { useState, useEffect } from 'react';
import { fetchImageList, generateStoreImageFromGoogleDrive } from '../utils/googleDriveImages';

// Fallback store images (used if the generated image list is unavailable)
const fallbackStoreImages = [
  {
    id: 'front-view',
    src: '/images/storeImages/01_store_front_view.jpg',
    alt: 'Front View',
    title: 'Front View',
    description: 'Front view of Holly Valley store'
  },
  {
    id: 'left-view',
    src: '/images/storeImages/02_store_left_view.jpg',
    alt: 'Left Side View',
    title: 'Left Side View',
    description: 'Left side view of Holly Valley store'
  },
  {
    id: 'right-view',
    src: '/images/storeImages/03_store_right_view.jpg',
    alt: 'Right Side View',
    title: 'Right Side View',
    description: 'Right side view of Holly Valley store'
  }
];

/**
 * Hook to fetch store images from Google Drive
 * @returns {Object} {storeImages, loading, error}
 */
export const useStoreImages = () => {
  const [storeImages, setStoreImages] = useState(fallbackStoreImages);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadStoreImages = async () => {
      setLoading(true);
      setError(null);

      try {
        const images = await fetchImageList('store-images.json');
        if (images.length > 0) {
          setStoreImages(images.map((image, index) => generateStoreImageFromGoogleDrive(image, index)));
        }
      } catch (err) {
        console.error('Error loading store images:', err);
        setError(err.message);
        setStoreImages(fallbackStoreImages);
      } finally {
        setLoading(false);
      }
    };

    loadStoreImages();
  }, []);

  return { storeImages, loading, error };
};

// Export store images for backward compatibility (will be populated after first load)
export let storeImages = fallbackStoreImages;

// Update storeImages when useStoreImages hook is used
// This is for components that don't use hooks
export const updateStoreImages = (images) => {
  storeImages = images;
};

// Slider Configuration
export const sliderConfig = {
  autoPlay: true,
  autoPlayInterval: 3000, // 3 seconds
  showDots: true,
  showNavigation: true,
  loop: true
};

// Managing store images: add, rename or delete files in the Google Drive folder, then redeploy
// (the daily deploy also picks them up). Files are sorted by name, so prefixes like 01_ set the order.
// See README.md for the folder setup.
