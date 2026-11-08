import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { photoGallery } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { SectionHeader } from "./SectionHeader";

type Photo = (typeof photoGallery)[number];

export function PhotoCard({
  photo,
  onOpen,
  className,
}: {
  photo: Photo;
  onOpen: () => void;
  className?: string;
}) {
  const { lang } = useLang();
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn("img-zoom group relative block w-full bg-navy text-left", className)}
    >
      <img
        src={photo.image}
        alt={photo.caption[lang]}
        loading="lazy"
        width={800}
        height={600}
        className="h-full w-full object-cover"
      />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/90 to-transparent p-3 pt-10 text-sm font-semibold text-navy-foreground">
        <Camera className="mr-1.5 inline h-4 w-4" />
        {photo.caption[lang]}
      </span>
    </button>
  );
}

export function PhotoGallery() {
  const { t, lang } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const cur = open !== null ? photoGallery[open] : null;
  const step = (d: number) =>
    setOpen((i) => (i === null ? i : (i + d + photoGallery.length) % photoGallery.length));

  return (
    <section>
      <SectionHeader title={t("photoGallery")} />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:grid-rows-2">
        {photoGallery.map((p, i) => (
          <PhotoCard
            key={p.id}
            photo={p}
            onOpen={() => setOpen(i)}
            className={
              i === 0 ? "col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto" : "aspect-[4/3]"
            }
          />
        ))}
      </div>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-4xl border-0 bg-navy p-0 text-navy-foreground">
          {cur && (
            <figure>
              <img
                src={cur.image}
                alt={cur.caption[lang]}
                className="max-h-[75vh] w-full object-contain"
              />
              <figcaption className="flex items-center justify-between gap-4 p-4">
                <DialogTitle className="text-base font-semibold">{cur.caption[lang]}</DialogTitle>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous"
                    className="border border-navy-foreground/30 p-2 hover:bg-primary"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next"
                    className="border border-navy-foreground/30 p-2 hover:bg-primary"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </figcaption>
            </figure>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
