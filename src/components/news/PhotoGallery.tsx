import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { usePublication } from "@/data/publication";
import { useLang } from "@/lib/use-lang";
import { cn } from "@/lib/utils";
import { SectionHeader } from "./SectionHeader";
import { ShareButton } from "./ShareButton";
import { articleSharePath } from "@/lib/share";

type Photo = { id: string; image: string; caption: { hi: string; en: string } };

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
  const photoGallery: Photo[] = usePublication()
    .articles.filter((article) => Boolean(article.image) && !article.isVideo)
    .slice(0, 5)
    .map((article) => ({
      id: article.id,
      image: article.image,
      caption: {
        hi: article.imageCaption || article.title,
        en: article.imageCaption || article.title,
      },
    }));
  const [open, setOpen] = useState<number | null>(null);
  const cur = open !== null ? photoGallery[open] : null;
  const step = (d: number) =>
    setOpen((i) => (i === null ? i : (i + d + photoGallery.length) % photoGallery.length));

  if (!photoGallery.length) return null;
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
                <div className="flex shrink-0 gap-2">
                  <ShareButton
                    path={articleSharePath(cur.id)}
                    title={cur.caption[lang]}
                    className="text-navy-foreground hover:bg-primary hover:text-primary-foreground"
                  />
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
