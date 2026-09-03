"use client";

import React, { useState, useRef } from "react";
import ReactCrop, {
  Crop,
  PixelCrop,
  PercentCrop,
  makeAspectCrop,
  centerCrop,
} from "react-image-crop";
import { useTranslations } from "next-intl";
import { Dialog } from "@/app/components/ui/Dialog";
import { buttonClass } from "@/app/components/ui/button";
import "react-image-crop/dist/ReactCrop.css";

interface ImageCropModalProps {
  imageFile: File;
  onCrop: (croppedFile: File) => void;
  onCancel: () => void;
  aspectRatio?: number; // width/height, undefined for free crop
}

export default function ImageCropModal({
  imageFile,
  onCrop,
  onCancel,
  aspectRatio,
}: ImageCropModalProps) {
  const tr = useTranslations("richText");
  const tCommon = useTranslations("common");
  const [imageSrc, setImageSrc] = useState<string>("");
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const imgRef = useRef<HTMLImageElement>(null);

  // Загружаем изображение
  React.useEffect(() => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageSrc(e.target?.result as string);
    };
    reader.readAsDataURL(imageFile);
  }, [imageFile]);

  // Инициализируем область обрезки при загрузке изображения
  const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;

    let initialCrop: PercentCrop;

    if (aspectRatio) {
      // Если задано соотношение сторон, создаем обрезку с этим соотношением
      initialCrop = makeAspectCrop(
        {
          unit: "%",
          width: 80,
        },
        aspectRatio,
        naturalWidth,
        naturalHeight
      ) as PercentCrop;
    } else {
      // Свободная обрезка - 80% от изображения по центру
      initialCrop = {
        unit: "%",
        x: 10,
        y: 10,
        width: 80,
        height: 80,
      };
    }

    const centeredCrop = centerCrop(initialCrop, naturalWidth, naturalHeight);
    setCrop(centeredCrop);
  };

  // Функция для обрезки изображения
  const handleCrop = async () => {
    if (!completedCrop || !imgRef.current) return;

    const image = imgRef.current;
    const canvas = document.createElement("canvas");
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    const pixelRatio = window.devicePixelRatio;

    canvas.width = completedCrop.width * scaleX * pixelRatio;
    canvas.height = completedCrop.height * scaleY * pixelRatio;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingQuality = "high";

    const cropX = completedCrop.x * scaleX;
    const cropY = completedCrop.y * scaleY;

    ctx.drawImage(
      image,
      cropX,
      cropY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY
    );

    canvas.toBlob((blob) => {
      if (blob) {
        const croppedFile = new File([blob], imageFile.name, {
          type: imageFile.type,
        });
        onCrop(croppedFile);
      }
    }, imageFile.type);
  };

  return (
    <Dialog
      wide
      title={tr("cropTitle")}
      subtitle={tr("cropHint")}
      onClose={onCancel}
      footer={
        <>
          <button type="button" onClick={onCancel} className={buttonClass("secondary")}>
            {tCommon("cancel")}
          </button>
          <button type="button" onClick={handleCrop} disabled={!completedCrop} className={buttonClass()}>
            {tr("cropApply")}
          </button>
        </>
      }
    >
      <div className="flex justify-center rounded-xl bg-slate-100 p-4">
        {imageSrc && (
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            onComplete={(c) => setCompletedCrop(c)}
            aspect={aspectRatio}
            minWidth={50}
            minHeight={50}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={imgRef} src={imageSrc} alt="" className="block max-h-[52dvh] max-w-full" onLoad={onImageLoad} />
          </ReactCrop>
        )}
      </div>
    </Dialog>
  );
}
