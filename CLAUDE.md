# 3x3 Image Generator

A simple web app to create a 3x3 grid of square images.

## Features

- Upload and crop images into a perfect 3x3 grid
- Each image is automatically cropped to a square (1:1 aspect ratio)
- Drag to reposition images during cropping
- Mobile-friendly with touch support
- No frameworks or dependencies - just plain HTML, CSS, and JavaScript

## How to Use

1. Click on any empty square in the 3x3 grid
2. Select an image from your device
3. In the crop modal:
   - Drag the image to reposition it
   - Click "Apply" to confirm or "Cancel" to abort
4. The cropped image appears in the grid
5. Click on any filled square to re-upload or re-crop that image

## File Structure

```
3x3/
├── index.html    - Main HTML structure
├── style.css     - All styling and layout
├── app.js        - Application logic
└── README.md     - This file
```

## Technical Details

### HTML (index.html)
- Simple structure with a 3x3 grid using data attributes
- Modal overlay for the crop interface
- Canvas element for image manipulation

### CSS (style.css)
- Grid layout using CSS Grid
- Responsive design that works on mobile and desktop
- Clean, minimal styling
- Hover effects for better UX

### JavaScript (app.js)
- **State Management**: Stores cropped images in an array
- **Image Upload**: Uses FileReader API to load images
- **Cropping**: Canvas-based cropping with drag and zoom
- **Event Handling**: Mouse and touch events for interaction
- **Re-upload**: Click any square to change its image

