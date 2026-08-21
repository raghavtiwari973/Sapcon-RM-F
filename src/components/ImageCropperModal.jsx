import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import getCroppedImg from '../utils/cropImage';
import { X, Check } from 'lucide-react';

const ImageCropperModal = ({ imageSrc, onComplete, onCancel }) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    try {
      const croppedImageBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      onComplete(croppedImageBlob);
    } catch (e) {
      console.error(e);
      alert('Error cropping image');
    }
  };

  if (!imageSrc) return null;

  return (
    <div className="modal-overlay animate-fade-in" style={{ zIndex: 9999 }}>
      <div className="modal-content card" style={{ width: '450px', maxWidth: '90vw', padding: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="modal-header" style={{ padding: '15px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Crop & Resize Picture</h3>
          <button className="btn-icon" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>
        
        <div style={{ position: 'relative', width: '100%', height: '350px', background: '#1e293b' }}>
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1} // 1:1 aspect ratio for avatars
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onCropComplete={onCropComplete}
            onZoomChange={setZoom}
          />
        </div>

        <div style={{ padding: '20px' }}>
          <label style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', display: 'block', fontWeight: 500 }}>Zoom level: {zoom}x</label>
          <input
            type="range"
            value={zoom}
            min={1}
            max={3}
            step={0.1}
            aria-labelledby="Zoom"
            onChange={(e) => setZoom(e.target.value)}
            style={{ width: '100%', marginBottom: '20px', cursor: 'pointer' }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave}>
              <Check size={16} /> Save Picture
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageCropperModal;
