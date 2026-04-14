import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import getCroppedImg from '../lib/cropImage';
import { useThemeColor } from '../hooks/useThemeColor';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedImageUrl: string) => void;
  onCancel: () => void;
}

export function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const groupColor = useThemeColor();

  const onCropCompleteCallback = useCallback(async (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
    const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
    setPreviewImage(croppedImage);
  }, [imageSrc]);

  const handleSave = async () => {
    try {
      if (croppedAreaPixels) {
        const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
        onCropComplete(croppedImage);
      }
    } catch (e) {
      console.error(e);
      onCancel();
    }
  };

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="w-[90vw] max-w-[400px] rounded-2xl p-0 overflow-hidden flex flex-col h-[75vh] z-[200]">
        <DialogHeader className="p-4 border-b bg-white z-10">
          <DialogTitle className="text-center">사진 편집</DialogTitle>
        </DialogHeader>
        <div className="relative flex-1 bg-black">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onCropComplete={onCropCompleteCallback}
            onZoomChange={setZoom}
          />
        </div>
        <div className="p-4 bg-white space-y-4 z-10">
          {previewImage && (
            <div className="flex justify-center">
              <img src={previewImage} alt="Preview" className="w-20 h-20 rounded-full object-cover border-2" style={{ borderColor: groupColor }} />
            </div>
          )}
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500">축소</span>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-labelledby="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              style={{ accentColor: groupColor }}
            />
            <span className="text-xs text-gray-500">확대</span>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" className="flex-1 rounded-xl border-2" style={{ borderColor: groupColor, color: groupColor }} onClick={onCancel}>
              취소
            </Button>
            <Button className="flex-1 rounded-xl text-white" style={{ backgroundColor: groupColor }} onClick={handleSave}>
              적용
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
