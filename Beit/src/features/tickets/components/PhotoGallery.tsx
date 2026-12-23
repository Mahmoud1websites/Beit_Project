import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLanguage } from "../../i18n/useLanguage";
import type { JobImage } from "../../jobs/types";

type Props = {
  images: JobImage[];
  title: string;
};

export default function PhotoGallery({ images, title }: Props) {
  const { isRtl, t } = useLanguage();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedImage =
    selectedIndex === null ? null : images[selectedIndex] ?? null;

  useEffect(() => {
    if (selectedIndex === null) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedIndex(null);
      if (event.key === "ArrowRight") {
        setSelectedIndex((current) =>
          current === null ? null : (current + 1) % images.length
        );
      }
      if (event.key === "ArrowLeft") {
        setSelectedIndex((current) =>
          current === null
            ? null
            : (current - 1 + images.length) % images.length
        );
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [images.length, selectedIndex]);

  if (images.length === 0) {
    return (
      <p className="m-0 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
        {t("technician.photos.empty")}
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setSelectedIndex(index)}
            aria-label={t("technician.photos.openPhoto", {
              number: index + 1,
              total: images.length,
            })}
            className="group aspect-[4/3] overflow-hidden rounded-lg border border-slate-200 bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7a6c]"
          >
            <img
              src={image.url}
              alt={t("technician.photos.photoAlt", {
                title,
                number: index + 1,
              })}
              loading="lazy"
              className="size-full object-cover transition group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {selectedImage && selectedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/90 p-3 sm:p-6"
          onClick={() => setSelectedIndex(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label={t("common.close")}
            className="absolute end-3 top-3 inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedIndex((selectedIndex - 1 + images.length) % images.length);
                }}
                aria-label={t("technician.photos.previous")}
                className="absolute start-3 inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                {isRtl ? (
                  <ChevronRight className="size-5" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="size-5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setSelectedIndex((selectedIndex + 1) % images.length);
                }}
                aria-label={t("technician.photos.next")}
                className="absolute end-3 inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                {isRtl ? (
                  <ChevronLeft className="size-5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="size-5" aria-hidden="true" />
                )}
              </button>
            </>
          )}
          <img
            src={selectedImage.url}
            alt={t("technician.photos.photoAlt", {
              title,
              number: selectedIndex + 1,
            })}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[85dvh] max-w-full rounded-lg object-contain"
          />
          <p className="absolute bottom-3 m-0 text-sm text-white">
            {t("technician.photos.counter", {
              current: selectedIndex + 1,
              total: images.length,
            })}
          </p>
        </div>
      )}
    </>
  );
}
