import { useEffect, useState, useCallback, useRef, memo } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useUpload } from "@/hooks/use-upload";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ArrowLeft, Save, Eye, Plus, Trash2, GripVertical, Upload, Image, Video, X, Loader2, MessageSquare, Lock, Unlock, Quote, Star, Briefcase, Calendar, ShoppingBag, Link2, Pencil, Phone, MessageCircle, Info, Sparkles, Brain, BarChart3, Lightbulb, Check, Copy, MapPin, Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { SiWhatsapp } from "react-icons/si";
import { Switch } from "@/components/ui/switch";
import { MediaLightbox, type LightboxItem } from "@/components/media-lightbox";
import { useLocation, useParams } from "wouter";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Portfolio, Section, Media, Endorsement, FeedbackPin } from "@shared/schema";

function MediaUploader({ sectionId, portfolioId }: { sectionId: string; portfolioId: string }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const { data: mediaItems, isLoading: mediaLoading } = useQuery<Media[]>({
    queryKey: ["/api/sections", sectionId, "media"],
  });

  const addMediaMutation = useMutation({
    mutationFn: async (data: { type: string; url: string; title: string }) => {
      const res = await apiRequest("POST", `/api/sections/${sectionId}/media`, {
        ...data,
        sortOrder: mediaItems?.length || 0,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sections", sectionId, "media"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to add media", variant: "destructive" });
    },
  });

  const deleteMediaMutation = useMutation({
    mutationFn: async (mediaId: string) => {
      await apiRequest("DELETE", `/api/media/${mediaId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sections", sectionId, "media"] });
      toast({ title: "Removed", description: "Media removed" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to remove media", variant: "destructive" });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (order: string[]) => {
      await apiRequest("POST", `/api/sections/${sectionId}/media/reorder`, { order });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sections", sectionId, "media"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reorder", variant: "destructive" });
      queryClient.invalidateQueries({ queryKey: ["/api/sections", sectionId, "media"] });
    },
  });

  const uploadSingleFile = useCallback(async (file: File) => {
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      toast({ title: "Invalid file", description: `"${file.name}" is not an image or video`, variant: "destructive" });
      return;
    }

    const maxSize = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: `"${file.name}" exceeds ${isVideo ? "100MB" : "10MB"}`,
        variant: "destructive",
      });
      return;
    }

    const urlRes = await fetch("/api/uploads/request-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
    });
    if (!urlRes.ok) throw new Error("Failed to get upload URL");
    const { uploadURL, objectPath } = await urlRes.json();

    // Upload with progress via XHR
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setUploadProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed")));
      xhr.onerror = () => reject(new Error("Upload failed"));
      xhr.open("PUT", uploadURL);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.send(file);
    });

    await addMediaMutation.mutateAsync({
      type: isVideo ? "video" : "image",
      url: objectPath,
      title: file.name,
    });
  }, [addMediaMutation, toast]);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      let ok = 0;
      for (const file of files) {
        setUploadProgress(0);
        try {
          await uploadSingleFile(file);
          ok += 1;
        } catch (err) {
          toast({ title: "Upload failed", description: `Could not upload "${file.name}"`, variant: "destructive" });
        }
      }
      if (ok > 0) {
        toast({ title: "Uploaded", description: `${ok} file${ok > 1 ? "s" : ""} uploaded successfully` });
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      e.target.value = "";
    }
  }, [uploadSingleFile, toast]);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    // External file drop
    if (e.dataTransfer.files.length > 0 && !dragId) {
      const files = Array.from(e.dataTransfer.files);
      setIsUploading(true);
      try {
        let ok = 0;
        for (const file of files) {
          setUploadProgress(0);
          try {
            await uploadSingleFile(file);
            ok += 1;
          } catch (err) {
            toast({ title: "Upload failed", description: `Could not upload "${file.name}"`, variant: "destructive" });
          }
        }
        if (ok > 0) toast({ title: "Uploaded", description: `${ok} file${ok > 1 ? "s" : ""} uploaded` });
      } finally {
        setIsUploading(false);
        setUploadProgress(null);
      }
    }
  }, [uploadSingleFile, dragId, toast]);

  const sortedMedia = mediaItems
    ? [...mediaItems].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    : [];

  const handleDragStart = (id: string) => (e: React.DragEvent) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = "move";
    // Required for Firefox
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDragOver = (id: string) => (e: React.DragEvent) => {
    if (!dragId || dragId === id) return;
    e.preventDefault();
    setOverId(id);
  };

  const handleDragEnd = () => {
    if (dragId && overId && dragId !== overId) {
      const fromIdx = sortedMedia.findIndex((m) => m.id === dragId);
      const toIdx = sortedMedia.findIndex((m) => m.id === overId);
      if (fromIdx !== -1 && toIdx !== -1) {
        const next = [...sortedMedia];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        // Optimistic cache update
        queryClient.setQueryData(
          ["/api/sections", sectionId, "media"],
          next.map((m, i) => ({ ...m, sortOrder: i }))
        );
        reorderMutation.mutate(next.map((m) => m.id));
      }
    }
    setDragId(null);
    setOverId(null);
  };

  const lightboxItems: LightboxItem[] = sortedMedia.map((m) => ({
    id: m.id,
    type: m.type,
    url: m.url,
    title: m.title,
  }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t('editor.media')}</Label>
        {sortedMedia.length > 0 && (
          <span className="text-xs text-muted-foreground">
            · {sortedMedia.length} {sortedMedia.length === 1 ? "item" : "items"}
          </span>
        )}
        <div className="ml-auto">
          <label htmlFor={`upload-${sectionId}`}>
            <Button
              size="sm"
              variant="outline"
              disabled={isUploading}
              onClick={() => document.getElementById(`upload-${sectionId}`)?.click()}
              data-testid={`button-upload-media-${sectionId}`}
            >
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 mr-1.5" />
              )}
              {isUploading
                ? uploadProgress !== null
                  ? `${uploadProgress}%`
                  : "Uploading..."
                : t('editor.addMedia')}
            </Button>
          </label>
          <input
            id={`upload-${sectionId}`}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={handleFileUpload}
            disabled={isUploading}
            data-testid={`input-file-${sectionId}`}
          />
        </div>
      </div>

      {mediaLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="aspect-video rounded-md" />
          ))}
        </div>
      ) : sortedMedia.length > 0 ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 gap-3"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {sortedMedia.map((item, i) => {
            const isDragging = dragId === item.id;
            const isOver = overId === item.id;
            return (
              <div
                key={item.id}
                className={`relative group rounded-lg overflow-visible border bg-muted transition-all ${
                  isDragging ? "opacity-40 scale-95" : ""
                } ${isOver ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
                data-testid={`media-item-${item.id}`}
                draggable
                onDragStart={handleDragStart(item.id)}
                onDragOver={handleDragOver(item.id)}
                onDragEnd={handleDragEnd}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDragEnd();
                }}
              >
                {/* Drag handle */}
                <button
                  type="button"
                  className="absolute top-2 left-2 z-10 p-1 rounded bg-black/60 backdrop-blur-sm text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
                  aria-label="Drag to reorder"
                  data-testid={`button-drag-${item.id}`}
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </button>

                {/* Type badge */}
                <div className="absolute bottom-2 left-2 z-10 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-sm text-white text-[10px] font-medium tracking-wider uppercase pointer-events-none">
                  {item.type === "video" ? "Video" : "Image"}
                </div>

                <div
                  className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5 dark:bg-white/5 cursor-zoom-in"
                  onClick={() => setPreviewIndex(i)}
                >
                  {item.type === "video" ? (
                    <div className="relative w-full h-full bg-black">
                      <video
                        src={item.url}
                        className="w-full h-full object-cover"
                        preload="metadata"
                        muted
                        playsInline
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                          <Video className="w-4 h-4 text-black" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <img
                      src={item.url}
                      alt={item.title || ""}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                      draggable={false}
                    />
                  )}
                </div>

                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  style={{ visibility: "visible" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMediaMutation.mutate(item.id);
                  }}
                  data-testid={`button-delete-media-${item.id}`}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="border-2 border-dashed border-border hover:border-primary/50 hover:bg-muted/30 rounded-lg p-8 text-center text-sm text-muted-foreground transition-colors cursor-pointer"
          onClick={() => document.getElementById(`upload-${sectionId}`)?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          data-testid={`dropzone-${sectionId}`}
        >
          <div className="flex flex-col items-center justify-center gap-2">
            <Upload className="w-8 h-8 text-muted-foreground/50" />
            <p className="font-medium">Drop images or videos here</p>
            <p className="text-xs">or click to browse · up to 10MB per image, 100MB per video</p>
          </div>
        </div>
      )}

      {previewIndex !== null && (
        <MediaLightbox
          items={lightboxItems}
          index={previewIndex}
          open={previewIndex !== null}
          onClose={() => setPreviewIndex(null)}
          onIndexChange={setPreviewIndex}
        />
      )}
    </div>
  );
}

function ImageUploadField({ value, onChange, testIdPrefix, aspectHint }: { value: string; onChange: (url: string) => void; testIdPrefix: string; aspectHint?: "landscape" | "square" }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { uploadFile, isUploading } = useUpload({
    onSuccess: (response) => {
      const path = response.objectPath.startsWith("/objects/")
        ? response.objectPath
        : `/objects/${response.objectPath}`;
      onChange(path);
    },
    onError: (error) => {
      toast({ title: t('editor.uploadFailed'), description: error.message, variant: "destructive" });
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: t('editor.invalidFileType'), variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: t('editor.fileTooLarge'), variant: "destructive" });
      return;
    }
    await uploadFile(file);
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative group">
          <img
            src={value.replace(/\/objects\/\/objects\//g, "/objects/")}
            alt=""
            className={`w-full object-cover rounded-md border ${aspectHint === "square" ? "h-32 w-32" : "h-40"}`}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            data-testid={`img-${testIdPrefix}-preview`}
          />
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ visibility: "visible" }}
            onClick={() => onChange("")}
            data-testid={`button-remove-${testIdPrefix}`}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <label
          className={`flex flex-col items-center justify-center border border-dashed rounded-md cursor-pointer hover-elevate transition-colors ${aspectHint === "square" ? "h-32 w-32" : "h-40 w-full"}`}
          data-testid={`button-upload-${testIdPrefix}`}
        >
          {isUploading ? (
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          ) : (
            <>
              <Upload className="w-6 h-6 text-muted-foreground mb-1" />
              <span className="text-sm text-muted-foreground">{t('editor.clickToUpload')}</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileSelect}
            disabled={isUploading}
            data-testid={`input-file-${testIdPrefix}`}
          />
        </label>
      )}
    </div>
  );
}

function VideoUploadField({ value, onChange, testIdPrefix }: { value: string; onChange: (url: string) => void; testIdPrefix: string }) {
  const { toast } = useToast();
  const { uploadFile, isUploading } = useUpload({
    onSuccess: (response) => {
      const path = response.objectPath.startsWith("/objects/")
        ? response.objectPath
        : `/objects/${response.objectPath}`;
      onChange(path);
    },
    onError: (error) => {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast({ title: "Invalid file type", description: "Please select a video file", variant: "destructive" });
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast({ title: "File too large", description: "Maximum size is 100MB", variant: "destructive" });
      return;
    }
    await uploadFile(file);
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative group">
          <video
            src={value.replace(/\/objects\/\/objects\//g, "/objects/")}
            className="w-full h-40 object-cover rounded-md border"
            controls
            data-testid={`video-${testIdPrefix}-preview`}
          />
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ visibility: "visible" }}
            onClick={() => onChange("")}
            data-testid={`button-remove-${testIdPrefix}`}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <label
          className="flex flex-col items-center justify-center border border-dashed rounded-md cursor-pointer hover-elevate transition-colors h-40 w-full"
          data-testid={`button-upload-${testIdPrefix}`}
        >
          {isUploading ? (
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          ) : (
            <>
              <Video className="w-6 h-6 text-muted-foreground mb-1" />
              <span className="text-sm text-muted-foreground">Click to upload video</span>
            </>
          )}
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleFileSelect}
            disabled={isUploading}
            data-testid={`input-file-${testIdPrefix}`}
          />
        </label>
      )}
    </div>
  );
}

function ServicesEditor({ section, onSave }: { section: Section; onSave: (sectionId: string, data: Partial<Section>) => void }) {
  const metadata = (section.metadata as any) || {};
  const [packages, setPackages] = useState<Array<{ title: string; description: string; price: string; deliverables: string; paymentLink: string }>>(metadata.packages || []);

  const savePackages = (updated: typeof packages) => {
    setPackages(updated);
    onSave(section.id, { metadata: { ...metadata, packages: updated } });
  };

  const addPackage = () => {
    savePackages([...packages, { title: "", description: "", price: "", deliverables: "", paymentLink: "" }]);
  };

  const updatePackage = (index: number, field: string, value: string) => {
    const updated = [...packages];
    (updated[index] as any)[field] = value;
    savePackages(updated);
  };

  const removePackage = (index: number) => {
    savePackages(packages.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Service Packages</Label>
        <Button size="sm" variant="outline" onClick={addPackage} data-testid={`button-add-package-${section.id}`}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Package
        </Button>
      </div>
      {packages.map((pkg, index) => (
        <Card key={index} className="p-4 space-y-3" data-testid={`card-package-${section.id}-${index}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Package {index + 1}</span>
            <Button size="icon" variant="ghost" onClick={() => removePackage(index)} data-testid={`button-remove-package-${section.id}-${index}`}>
              <Trash2 className="w-3.5 h-3.5 text-destructive" />
            </Button>
          </div>
          <Input
            value={pkg.title}
            onChange={(e) => updatePackage(index, "title", e.target.value)}
            placeholder="Package title"
            data-testid={`input-package-title-${section.id}-${index}`}
          />
          <Textarea
            value={pkg.description}
            onChange={(e) => updatePackage(index, "description", e.target.value)}
            placeholder="Package description"
            className="min-h-[60px] resize-none"
            data-testid={`input-package-description-${section.id}-${index}`}
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              value={pkg.price}
              onChange={(e) => updatePackage(index, "price", e.target.value)}
              placeholder="Price (e.g. $99)"
              data-testid={`input-package-price-${section.id}-${index}`}
            />
            <Input
              value={pkg.paymentLink}
              onChange={(e) => updatePackage(index, "paymentLink", e.target.value)}
              placeholder="Payment link URL"
              data-testid={`input-package-payment-link-${section.id}-${index}`}
            />
          </div>
          <Input
            value={pkg.deliverables}
            onChange={(e) => updatePackage(index, "deliverables", e.target.value)}
            placeholder="Deliverables (comma-separated)"
            data-testid={`input-package-deliverables-${section.id}-${index}`}
          />
        </Card>
      ))}
    </div>
  );
}

function StoreEditor({ section, onSave }: { section: Section; onSave: (sectionId: string, data: Partial<Section>) => void }) {
  const metadata = (section.metadata as any) || {};
  const [products, setProducts] = useState<Array<{ title: string; description: string; price: string; paymentLink: string }>>(metadata.products || []);

  const saveProducts = (updated: typeof products) => {
    setProducts(updated);
    onSave(section.id, { metadata: { ...metadata, products: updated } });
  };

  const addProduct = () => {
    saveProducts([...products, { title: "", description: "", price: "", paymentLink: "" }]);
  };

  const updateProduct = (index: number, field: string, value: string) => {
    const updated = [...products];
    (updated[index] as any)[field] = value;
    saveProducts(updated);
  };

  const removeProduct = (index: number) => {
    saveProducts(products.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Products</Label>
        <Button size="sm" variant="outline" onClick={addProduct} data-testid={`button-add-product-${section.id}`}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Product
        </Button>
      </div>
      {products.map((product, index) => (
        <Card key={index} className="p-4 space-y-3" data-testid={`card-product-${section.id}-${index}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Product {index + 1}</span>
            <Button size="icon" variant="ghost" onClick={() => removeProduct(index)} data-testid={`button-remove-product-${section.id}-${index}`}>
              <Trash2 className="w-3.5 h-3.5 text-destructive" />
            </Button>
          </div>
          <Input
            value={product.title}
            onChange={(e) => updateProduct(index, "title", e.target.value)}
            placeholder="Product title"
            data-testid={`input-product-title-${section.id}-${index}`}
          />
          <Textarea
            value={product.description}
            onChange={(e) => updateProduct(index, "description", e.target.value)}
            placeholder="Product description"
            className="min-h-[60px] resize-none"
            data-testid={`input-product-description-${section.id}-${index}`}
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              value={product.price}
              onChange={(e) => updateProduct(index, "price", e.target.value)}
              placeholder="Price (e.g. $29)"
              data-testid={`input-product-price-${section.id}-${index}`}
            />
            <Input
              value={product.paymentLink}
              onChange={(e) => updateProduct(index, "paymentLink", e.target.value)}
              placeholder="Payment link URL"
              data-testid={`input-product-payment-link-${section.id}-${index}`}
            />
          </div>
        </Card>
      ))}
    </div>
  );
}

function CollaboratorsEditor({ section, onSave }: { section: Section; onSave: (sectionId: string, data: Partial<Section>) => void }) {
  const metadata = (section.metadata as any) || {};
  const [collaborators, setCollaborators] = useState<Array<{ name: string; role: string; url: string }>>(metadata.collaborators || []);

  const saveCollaborators = (updated: typeof collaborators) => {
    setCollaborators(updated);
    onSave(section.id, { metadata: { ...metadata, collaborators: updated } });
  };

  const addCollaborator = () => {
    saveCollaborators([...collaborators, { name: "", role: "", url: "" }]);
  };

  const updateCollaborator = (index: number, field: string, value: string) => {
    const updated = [...collaborators];
    (updated[index] as any)[field] = value;
    saveCollaborators(updated);
  };

  const removeCollaborator = (index: number) => {
    saveCollaborators(collaborators.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Collaborators</Label>
        <Button size="sm" variant="outline" onClick={addCollaborator} data-testid={`button-add-collaborator-${section.id}`}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Collaborator
        </Button>
      </div>
      {collaborators.map((collab, index) => (
        <div key={index} className="flex flex-wrap items-center gap-2" data-testid={`collaborator-${section.id}-${index}`}>
          <Input
            value={collab.name}
            onChange={(e) => updateCollaborator(index, "name", e.target.value)}
            placeholder="Name"
            className="flex-1 min-w-[120px]"
            data-testid={`input-collaborator-name-${section.id}-${index}`}
          />
          <Input
            value={collab.role}
            onChange={(e) => updateCollaborator(index, "role", e.target.value)}
            placeholder="Role"
            className="flex-1 min-w-[120px]"
            data-testid={`input-collaborator-role-${section.id}-${index}`}
          />
          <Input
            value={collab.url}
            onChange={(e) => updateCollaborator(index, "url", e.target.value)}
            placeholder="URL (optional)"
            className="flex-1 min-w-[120px]"
            data-testid={`input-collaborator-url-${section.id}-${index}`}
          />
          <Button size="icon" variant="ghost" onClick={() => removeCollaborator(index)} data-testid={`button-remove-collaborator-${section.id}-${index}`}>
            <Trash2 className="w-3.5 h-3.5 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  );
}

function StarRating({ value, onChange, testIdPrefix }: { value: number; onChange: (rating: number) => void; testIdPrefix: string }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="focus:outline-none"
          data-testid={`${testIdPrefix}-star-${star}`}
        >
          <Star
            className={`w-5 h-5 ${star <= value ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
          />
        </button>
      ))}
    </div>
  );
}

const DebouncedSectionEditor = memo(function DebouncedSectionEditor({
  section,
  onSave,
  placeholderTitle,
  placeholderContent,
}: {
  section: Section;
  onSave: (sectionId: string, data: Partial<Section>) => void;
  placeholderTitle: string;
  placeholderContent: string;
}) {
  const [localTitle, setLocalTitle] = useState(section.title);
  const [localContent, setLocalContent] = useState(section.content || "");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalTitle(section.title);
    setLocalContent(section.content || "");
  }, [section.id]);

  const debouncedSave = useCallback(
    (field: string, value: string) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        onSave(section.id, { [field]: value });
      }, 600);
    },
    [section.id, onSave]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return (
    <div className="space-y-3">
      <Input
        value={localTitle}
        onChange={(e) => {
          setLocalTitle(e.target.value);
          debouncedSave("title", e.target.value);
        }}
        placeholder={placeholderTitle}
        data-testid={`input-section-title-${section.id}`}
      />
      <Textarea
        value={localContent}
        onChange={(e) => {
          setLocalContent(e.target.value);
          debouncedSave("content", e.target.value);
        }}
        placeholder={placeholderContent}
        className="min-h-[100px] resize-none"
        data-testid={`input-section-content-${section.id}`}
      />
    </div>
  );
});

export default function Editor() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const portfolioId = params.id;

  const [form, setForm] = useState({
    title: "",
    slug: "",
    tagline: "",
    bio: "",
    theme: "default",
    primaryColor: "#3b82f6",
    fontFamily: "default",
    coverImageUrl: "",
    avatarUrl: "",
    heroVideoUrl: "",
    cursorStyle: "default",
    visibility: "public",
    locationName: "",
    locationLat: "",
    locationLng: "",
    contactEmail: "",
    contactPhone: "",
    websiteUrl: "",
    linkedinUrl: "",
    githubUrl: "",
    twitterUrl: "",
  });

  const [endorsementForm, setEndorsementForm] = useState({
    name: "",
    role: "",
    company: "",
    quote: "",
    platform: "",
    rating: 0,
  });

  const [showCtaForm, setShowCtaForm] = useState(false);
  const [editingCtaId, setEditingCtaId] = useState<string | null>(null);
  const [ctaForm, setCtaForm] = useState({
    label: "",
    type: "hire",
    url: "",
    style: "default",
  });

  const { data: portfolio, isLoading } = useQuery<Portfolio>({
    queryKey: ["/api/portfolios", portfolioId],
  });

  const { data: sections, isLoading: sectionsLoading } = useQuery<Section[]>({
    queryKey: ["/api/portfolios", portfolioId, "sections"],
  });

  useEffect(() => {
    if (portfolio) {
      setForm({
        title: portfolio.title || "",
        slug: portfolio.slug || "",
        tagline: portfolio.tagline || "",
        bio: portfolio.bio || "",
        theme: portfolio.theme || "default",
        primaryColor: portfolio.primaryColor || "#3b82f6",
        fontFamily: portfolio.fontFamily || "default",
        coverImageUrl: portfolio.coverImageUrl || "",
        avatarUrl: portfolio.avatarUrl || "",
        heroVideoUrl: portfolio.heroVideoUrl || "",
        cursorStyle: portfolio.cursorStyle || "default",
        visibility: portfolio.visibility || "public",
        locationName: portfolio.locationName || "",
        locationLat: portfolio.locationLat || "",
        locationLng: portfolio.locationLng || "",
        contactEmail: portfolio.contactEmail || "",
        contactPhone: portfolio.contactPhone || "",
        websiteUrl: portfolio.websiteUrl || "",
        linkedinUrl: portfolio.linkedinUrl || "",
        githubUrl: portfolio.githubUrl || "",
        twitterUrl: portfolio.twitterUrl || "",
      });
    }
  }, [portfolio]);

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<typeof form>) => {
      const res = await apiRequest("PATCH", `/api/portfolios/${portfolioId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios"] });
      toast({ title: t('editor.saved'), description: "Portfolio updated successfully" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: error.message || "Failed to save", variant: "destructive" });
    },
  });

  const addSectionMutation = useMutation({
    mutationFn: async (type: string) => {
      const titles: Record<string, string> = {
        about: "About Me",
        experience: "Experience",
        projects: "Projects",
        skills: "Skills",
        education: "Education",
        testimonials: "Testimonials",
        contact: "Contact",
        gallery: "Gallery",
        services: "Services",
        store: "Store",
      };
      const res = await apiRequest("POST", `/api/portfolios/${portfolioId}/sections`, {
        type,
        title: titles[type] || type,
        portfolioId,
        content: "",
        sortOrder: (sections?.length || 0),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "sections"] });
      toast({ title: "Added", description: "Section added" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to add section", variant: "destructive" });
    },
  });

  const deleteSectionMutation = useMutation({
    mutationFn: async (sectionId: string) => {
      await apiRequest("DELETE", `/api/sections/${sectionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "sections"] });
      toast({ title: "Deleted", description: "Section removed" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete section", variant: "destructive" });
    },
  });

  const updateSectionMutation = useMutation({
    mutationFn: async ({ sectionId, data }: { sectionId: string; data: Partial<Section> }) => {
      const res = await apiRequest("PATCH", `/api/sections/${sectionId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "sections"] });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update section", variant: "destructive" });
    },
  });

  const handleSectionSave = useCallback(
    (sectionId: string, data: Partial<Section>) => {
      updateSectionMutation.mutate({ sectionId, data });
    },
    []
  );

  const { data: endorsements, isLoading: endorsementsLoading } = useQuery<Endorsement[]>({
    queryKey: ["/api/portfolios", portfolioId, "endorsements"],
  });

  const addEndorsementMutation = useMutation({
    mutationFn: async (data: { name: string; role: string; company: string; quote: string; platform?: string; rating?: number }) => {
      const payload: any = { ...data, sortOrder: endorsements?.length || 0 };
      if (data.platform) payload.platform = data.platform;
      if (data.rating && data.rating > 0) payload.rating = data.rating;
      const res = await apiRequest("POST", `/api/portfolios/${portfolioId}/endorsements`, payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "endorsements"] });
      setEndorsementForm({ name: "", role: "", company: "", quote: "", platform: "", rating: 0 });
      toast({ title: "Added", description: "Endorsement added" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to add endorsement", variant: "destructive" });
    },
  });

  const deleteEndorsementMutation = useMutation({
    mutationFn: async (endorsementId: string) => {
      await apiRequest("DELETE", `/api/endorsements/${endorsementId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "endorsements"] });
      toast({ title: "Deleted", description: "Endorsement removed" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete endorsement", variant: "destructive" });
    },
  });

  const { data: ctas, isLoading: ctasLoading } = useQuery<Array<{ id: string; label: string; type: string; url: string; style: string; sortOrder: number; enabled: boolean }>>({
    queryKey: ["/api/portfolios", portfolioId, "ctas"],
  });

  const addCtaMutation = useMutation({
    mutationFn: async (data: { label: string; type: string; url: string; style: string; sortOrder: number; enabled: boolean }) => {
      const res = await apiRequest("POST", `/api/portfolios/${portfolioId}/ctas`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "ctas"] });
      setCtaForm({ label: "", type: "hire", url: "", style: "default" });
      setShowCtaForm(false);
      toast({ title: "Added", description: "CTA added" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to add CTA", variant: "destructive" });
    },
  });

  const updateCtaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<{ label: string; type: string; url: string; style: string; sortOrder: number; enabled: boolean }> }) => {
      const res = await apiRequest("PATCH", `/api/ctas/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "ctas"] });
      setEditingCtaId(null);
      setCtaForm({ label: "", type: "hire", url: "", style: "default" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update CTA", variant: "destructive" });
    },
  });

  const deleteCtaMutation = useMutation({
    mutationFn: async (ctaId: string) => {
      await apiRequest("DELETE", `/api/ctas/${ctaId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "ctas"] });
      toast({ title: "Deleted", description: "CTA removed" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete CTA", variant: "destructive" });
    },
  });

  const [pinPopoverSection, setPinPopoverSection] = useState<string | null>(null);
  const [pinValue, setPinValue] = useState("");

  const setPinMutation = useMutation({
    mutationFn: async ({ sectionId, pin }: { sectionId: string; pin: string | null }) => {
      const res = await apiRequest("POST", `/api/sections/${sectionId}/set-pin`, { pin });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "sections"] });
      setPinPopoverSection(null);
      setPinValue("");
      toast({ title: "Updated", description: "Section protection updated" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to set pin", variant: "destructive" });
    },
  });

  const [reviewUrl, setReviewUrl] = useState("");

  const generateReviewTokenMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/portfolios/${portfolioId}/review-token`);
      return res.json();
    },
    onSuccess: (data: { token: string; url: string }) => {
      setReviewUrl(`${window.location.origin}${data.url}`);
      toast({ title: "Generated", description: "Review link created" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to generate review link", variant: "destructive" });
    },
  });

  const { data: feedbackPinsData, isLoading: feedbackPinsLoading } = useQuery<FeedbackPin[]>({
    queryKey: ["/api/portfolios", portfolioId, "feedback-pins"],
  });

  const deleteFeedbackPinMutation = useMutation({
    mutationFn: async (pinId: string) => {
      await apiRequest("DELETE", `/api/feedback-pins/${pinId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolios", portfolioId, "feedback-pins"] });
      toast({ title: "Deleted", description: "Feedback pin removed" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete feedback pin", variant: "destructive" });
    },
  });

  const [bioDialogOpen, setBioDialogOpen] = useState(false);
  const [bioForm, setBioForm] = useState({ role: "", skills: "", tone: "formal" });
  const [generatedBios, setGeneratedBios] = useState<Array<{ label: string; text: string }>>([]);

  const generateBioMutation = useMutation({
    mutationFn: async (data: { role: string; skills: string; tone: string }) => {
      const res = await apiRequest("POST", "/api/ai/generate-bio", data);
      return res.json();
    },
    onSuccess: (data: { bios: Array<{ label: string; text: string }> }) => {
      setGeneratedBios(data.bios || []);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to generate bio", variant: "destructive" });
    },
  });

  const [caseStudyDialogOpen, setCaseStudyDialogOpen] = useState(false);
  const [caseStudySectionId, setCaseStudySectionId] = useState<string | null>(null);
  const [caseStudyBrief, setCaseStudyBrief] = useState("");
  const [caseStudySectionTitle, setCaseStudySectionTitle] = useState("");

  const generateCaseStudyMutation = useMutation({
    mutationFn: async (data: { brief: string; projectTitle: string }) => {
      const res = await apiRequest("POST", "/api/ai/generate-case-study", data);
      return res.json();
    },
    onSuccess: (data: { caseStudy: { problem: string; approach: string; solution: string; outcome: string } }) => {
      const cs = data.caseStudy;
      const formatted = `Problem:\n${cs.problem}\n\nApproach:\n${cs.approach}\n\nSolution:\n${cs.solution}\n\nOutcome:\n${cs.outcome}`;
      if (caseStudySectionId) {
        updateSectionMutation.mutate({ sectionId: caseStudySectionId, data: { content: formatted } });
      }
      setCaseStudyDialogOpen(false);
      setCaseStudyBrief("");
      toast({ title: "Generated", description: "Case study has been added to your section" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Session expired", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/signin"; }, 500);
        return;
      }
      toast({ title: "Error", description: "Failed to generate case study", variant: "destructive" });
    },
  });

  const templateSuggestions: Record<string, string[]> = {
    "job-seeker": ["about", "experience", "skills", "education", "projects"],
    "business": ["about", "services", "gallery", "testimonials", "contact"],
    "creative": ["about", "gallery", "projects", "skills", "testimonials"],
  };

  const applySuggestedOrder = () => {
    if (!sections || !portfolio) return;
    const template = portfolio.template || "custom";
    const suggested = templateSuggestions[template];
    if (!suggested) return;

    const sortedSections = [...sections].sort((a, b) => {
      const aIdx = suggested.indexOf(a.type);
      const bIdx = suggested.indexOf(b.type);
      const aOrder = aIdx >= 0 ? aIdx : suggested.length;
      const bOrder = bIdx >= 0 ? bIdx : suggested.length;
      return aOrder - bOrder;
    });

    sortedSections.forEach((section, index) => {
      updateSectionMutation.mutate({ sectionId: section.id, data: { sortOrder: index } });
    });
    toast({ title: "Reordered", description: "Sections have been reordered based on suggestion" });
  };

  const calculateSeoScore = () => {
    let score = 0;
    const items: Array<{ label: string; met: boolean; points: number }> = [];

    const titleOk = (form.title || "").length > 5;
    items.push({ label: "Title longer than 5 characters", met: titleOk, points: 15 });
    if (titleOk) score += 15;

    const taglineOk = (form.tagline || "").trim().length > 0;
    items.push({ label: "Tagline present", met: taglineOk, points: 15 });
    if (taglineOk) score += 15;

    const bioOk = (form.bio || "").trim().length > 0;
    items.push({ label: "Bio present", met: bioOk, points: 15 });
    if (bioOk) score += 15;

    const hasSections = (sections?.length || 0) > 0;
    items.push({ label: "Has sections", met: hasSections, points: 10 });
    if (hasSections) score += 10;

    const hasMedia = sections?.some(s => s.type === "gallery") || false;
    items.push({ label: "Has media/gallery", met: hasMedia, points: 10 });
    if (hasMedia) score += 10;

    let socialPoints = 0;
    const socials = [
      { label: "LinkedIn URL", value: form.linkedinUrl },
      { label: "GitHub URL", value: form.githubUrl },
      { label: "Twitter URL", value: form.twitterUrl },
    ];
    socials.forEach(s => {
      const filled = (s.value || "").trim().length > 0;
      if (filled) socialPoints += 10;
    });
    const socialScore = Math.min(socialPoints, 25);
    items.push({ label: "Social links filled (up to 25pts)", met: socialScore > 0, points: 25 });
    score += socialScore;

    const coverOk = (form.coverImageUrl || "").trim().length > 0;
    items.push({ label: "Cover image set", met: coverOk, points: 10 });
    if (coverOk) score += 10;

    return { score: Math.min(score, 100), items };
  };

  const ctaTypeLabels: Record<string, string> = {
    hire: t('editor.hireMe'),
    book: t('editor.bookCall'),
    buy: t('editor.buyNow'),
    whatsapp: t('editor.whatsapp'),
    contact: t('editor.contact'),
    follow: t('editor.follow'),
    custom: t('editor.custom'),
  };

  const getCtaTypeIcon = (type: string) => {
    switch (type) {
      case "hire": return <Briefcase className="w-3.5 h-3.5" />;
      case "book": return <Calendar className="w-3.5 h-3.5" />;
      case "buy": return <ShoppingBag className="w-3.5 h-3.5" />;
      case "whatsapp": return <SiWhatsapp className="w-3.5 h-3.5" />;
      case "contact": return <Phone className="w-3.5 h-3.5" />;
      case "follow": return <Link2 className="w-3.5 h-3.5" />;
      default: return <Link2 className="w-3.5 h-3.5" />;
    }
  };

  const getCtaUrlPlaceholder = (type: string) => {
    switch (type) {
      case "whatsapp": return "https://wa.me/923001234567";
      case "hire": return "https://example.com/hire";
      case "book": return "https://calendly.com/your-name";
      case "buy": return "https://example.com/buy";
      case "contact": return "mailto:you@example.com";
      case "follow": return "https://instagram.com/your-handle";
      default: return "https://example.com";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b h-16 flex items-center px-6 gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-5 w-40" />
        </header>
        <div className="max-w-4xl mx-auto p-6 space-y-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  const sectionTypes = ["about", "experience", "projects", "skills", "education", "certifications", "testimonials", "gallery", "contact", "services", "store"];

  const getSectionIcon = (type: string) => {
    if (type === "gallery") return <Image className="w-3.5 h-3.5" />;
    return null;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-3">
            <Button size="icon" variant="ghost" onClick={() => setLocation("/")} data-testid="button-back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <span className="font-serif font-bold text-lg truncate" data-testid="text-editor-title">
              {form.title || "Untitled"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {portfolio && (
              <a href={`/p/${portfolio.slug}`} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline" data-testid="button-preview">
                  <Eye className="w-3.5 h-3.5 mr-1.5" />
                  Preview
                </Button>
              </a>
            )}
            <Button
              size="sm"
              onClick={() => updateMutation.mutate(form)}
              disabled={updateMutation.isPending}
              data-testid="button-save"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {updateMutation.isPending ? t('editor.saving') : t('editor.saveChanges')}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="general" className="space-y-6">
          <TabsList data-testid="tabs-editor">
            <TabsTrigger value="general" data-testid="tab-general">General</TabsTrigger>
            <TabsTrigger value="sections" data-testid="tab-sections">{t('editor.sections')}</TabsTrigger>
            <TabsTrigger value="endorsements" data-testid="tab-endorsements">{t('editor.endorsementsSection')}</TabsTrigger>
            <TabsTrigger value="contact" data-testid="tab-contact">Contact & Links</TabsTrigger>
            <TabsTrigger value="location" data-testid="tab-location">{t('editor.location')}</TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
            <TabsTrigger value="ctas" data-testid="tab-ctas">CTAs</TabsTrigger>
            <TabsTrigger value="feedback" data-testid="tab-feedback">Feedback</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6">
            <Card className="p-6 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="title">{t('editor.portfolioTitle')}</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="My Professional Portfolio"
                  data-testid="input-title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">{t('editor.slug')}</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground whitespace-nowrap">/p/</span>
                  <Input
                    id="slug"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
                    placeholder="my-portfolio"
                    data-testid="input-slug"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tagline">{t('editor.tagline')}</Label>
                <Input
                  id="tagline"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="Full Stack Developer | Creative Designer"
                  data-testid="input-tagline"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">{t('editor.bio')}</Label>
                <Textarea
                  id="bio"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Tell your story..."
                  className="min-h-[120px] resize-none"
                  data-testid="input-bio"
                />
                <Dialog open={bioDialogOpen} onOpenChange={(open) => { setBioDialogOpen(open); if (!open) setGeneratedBios([]); }}>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setBioDialogOpen(true)}
                      data-testid="button-generate-bio"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                      Generate Bio with AI
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Brain className="w-5 h-5" />
                        AI Bio Writer
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="bio-role">Current Role</Label>
                        <Input
                          id="bio-role"
                          value={bioForm.role}
                          onChange={(e) => setBioForm({ ...bioForm, role: e.target.value })}
                          placeholder="e.g. Full Stack Developer"
                          data-testid="input-bio-role"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="bio-skills">Top 3 Skills (comma separated)</Label>
                        <Input
                          id="bio-skills"
                          value={bioForm.skills}
                          onChange={(e) => setBioForm({ ...bioForm, skills: e.target.value })}
                          placeholder="e.g. React, Node.js, TypeScript"
                          data-testid="input-bio-skills"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Tone</Label>
                        <Select value={bioForm.tone} onValueChange={(val) => setBioForm({ ...bioForm, tone: val })}>
                          <SelectTrigger data-testid="select-bio-tone">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="formal">Formal</SelectItem>
                            <SelectItem value="creative">Creative</SelectItem>
                            <SelectItem value="punchy">Punchy</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        onClick={() => {
                          if (!bioForm.role || !bioForm.skills) {
                            toast({ title: "Missing fields", description: "Role and skills are required", variant: "destructive" });
                            return;
                          }
                          generateBioMutation.mutate(bioForm);
                        }}
                        disabled={generateBioMutation.isPending}
                        data-testid="button-generate-bio-submit"
                      >
                        {generateBioMutation.isPending ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                            Generate
                          </>
                        )}
                      </Button>
                      {generatedBios.length > 0 && (
                        <div className="space-y-3 pt-2">
                          {generatedBios.map((bio, idx) => (
                            <Card key={idx} className="p-4 space-y-2" data-testid={`card-bio-variant-${idx}`}>
                              <div className="flex items-center justify-between gap-2">
                                <Badge variant="secondary" data-testid={`text-bio-label-${idx}`}>{bio.label}</Badge>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setForm({ ...form, bio: bio.text });
                                    setBioDialogOpen(false);
                                    setGeneratedBios([]);
                                    toast({ title: "Applied", description: "Bio has been set" });
                                  }}
                                  data-testid={`button-use-bio-${idx}`}
                                >
                                  Use This
                                </Button>
                              </div>
                              <p className="text-sm text-muted-foreground" data-testid={`text-bio-content-${idx}`}>{bio.text}</p>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="sections" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold">{t('editor.sections')}</h3>
                <p className="text-sm text-muted-foreground">Add sections with text, images, and videos</p>
              </div>
              <Select onValueChange={(val) => addSectionMutation.mutate(val)}>
                <SelectTrigger className="w-[180px]" data-testid="select-add-section">
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  <SelectValue placeholder={t('editor.addSection')} />
                </SelectTrigger>
                <SelectContent>
                  {sectionTypes.map((type) => (
                    <SelectItem key={type} value={type} data-testid={`option-section-${type}`}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {sections && sections.length >= 3 && portfolio && templateSuggestions[portfolio.template || ""] && (
              <Card className="p-4 flex gap-3 items-start" data-testid="card-layout-suggestion">
                <Lightbulb className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-medium">Smart Layout Suggestion</p>
                  <p className="text-sm text-muted-foreground">
                    Based on your "{portfolio.template}" template, we suggest ordering your sections as:{" "}
                    {templateSuggestions[portfolio.template || ""]?.join(" → ")}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={applySuggestedOrder}
                    data-testid="button-apply-suggested-order"
                  >
                    <Lightbulb className="w-3.5 h-3.5 mr-1.5" />
                    Apply Suggested Order
                  </Button>
                </div>
              </Card>
            )}

            {sectionsLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="h-5 w-1/3 mb-3" />
                    <Skeleton className="h-20 w-full" />
                  </Card>
                ))}
              </div>
            ) : sections && sections.length > 0 ? (
              <div className="space-y-4">
                {sections.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((section) => (
                  <Card key={section.id} className="p-5 space-y-4" data-testid={`card-section-${section.id}`}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <GripVertical className="w-4 h-4 text-muted-foreground" />
                        <div className="flex items-center gap-2">
                          {getSectionIcon(section.type)}
                          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {section.type}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {section.pinHash ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setPinMutation.mutate({ sectionId: section.id, pin: null })}
                            data-testid={`button-unlock-section-${section.id}`}
                          >
                            <Lock className="w-3.5 h-3.5 text-yellow-500" />
                          </Button>
                        ) : (
                          <Popover open={pinPopoverSection === section.id} onOpenChange={(open) => {
                            if (open) { setPinPopoverSection(section.id); setPinValue(""); } else { setPinPopoverSection(null); }
                          }}>
                            <PopoverTrigger asChild>
                              <Button size="icon" variant="ghost" data-testid={`button-lock-section-${section.id}`}>
                                <Unlock className="w-3.5 h-3.5 text-muted-foreground" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-56 space-y-3">
                              <p className="text-sm font-medium">Set 4-digit PIN</p>
                              <Input
                                value={pinValue}
                                onChange={(e) => setPinValue(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                placeholder="1234"
                                maxLength={4}
                                data-testid={`input-pin-${section.id}`}
                              />
                              <Button
                                size="sm"
                                disabled={pinValue.length !== 4 || setPinMutation.isPending}
                                onClick={() => setPinMutation.mutate({ sectionId: section.id, pin: pinValue })}
                                data-testid={`button-set-pin-${section.id}`}
                              >
                                {setPinMutation.isPending ? "Setting..." : "Set PIN"}
                              </Button>
                            </PopoverContent>
                          </Popover>
                        )}
                        <Select
                          value={section.visibility || "public"}
                          onValueChange={(val) =>
                            updateSectionMutation.mutate({
                              sectionId: section.id,
                              data: { visibility: val },
                            })
                          }
                        >
                          <SelectTrigger className="w-[120px]" data-testid={`select-section-visibility-${section.id}`}>
                            {(section.visibility || "public") === "public" ? (
                              <Unlock className="w-3 h-3 mr-1.5" />
                            ) : (
                              <Lock className="w-3 h-3 mr-1.5" />
                            )}
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="public" data-testid={`option-visibility-public-${section.id}`}>{t('editor.publicSection')}</SelectItem>
                            <SelectItem value="private" data-testid={`option-visibility-private-${section.id}`}>{t('editor.privateSection')}</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            if (confirm("Delete this section?")) {
                              deleteSectionMutation.mutate(section.id);
                            }
                          }}
                          data-testid={`button-delete-section-${section.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <DebouncedSectionEditor
                      section={section}
                      onSave={handleSectionSave}
                      placeholderTitle={t('editor.sectionTitle')}
                      placeholderContent={t('editor.sectionContent')}
                    />
                    {section.type === "services" && (
                      <ServicesEditor section={section} onSave={handleSectionSave} />
                    )}
                    {section.type === "store" && (
                      <StoreEditor section={section} onSave={handleSectionSave} />
                    )}
                    {section.type === "projects" && (
                      <>
                        <CollaboratorsEditor section={section} onSave={handleSectionSave} />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCaseStudySectionId(section.id);
                            setCaseStudySectionTitle(section.title);
                            setCaseStudyBrief("");
                            setCaseStudyDialogOpen(true);
                          }}
                          data-testid={`button-generate-case-study-${section.id}`}
                        >
                          <Brain className="w-3.5 h-3.5 mr-1.5" />
                          Generate Case Study
                        </Button>
                      </>
                    )}
                    <div className="border-t pt-4">
                      <MediaUploader sectionId={section.id} portfolioId={portfolioId!} />
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center space-y-3">
                <p className="text-muted-foreground">No sections yet. Add one to get started.</p>
              </Card>
            )}

            <Dialog open={caseStudyDialogOpen} onOpenChange={setCaseStudyDialogOpen}>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Brain className="w-5 h-5" />
                    AI Case Study Generator
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="case-study-brief">Brief Description</Label>
                    <Input
                      id="case-study-brief"
                      value={caseStudyBrief}
                      onChange={(e) => setCaseStudyBrief(e.target.value)}
                      placeholder="e.g. Built a real-time dashboard for monitoring IoT devices"
                      data-testid="input-case-study-brief"
                    />
                  </div>
                  <Button
                    onClick={() => {
                      if (!caseStudyBrief.trim()) {
                        toast({ title: "Missing field", description: "Please enter a brief description", variant: "destructive" });
                        return;
                      }
                      generateCaseStudyMutation.mutate({ brief: caseStudyBrief, projectTitle: caseStudySectionTitle });
                    }}
                    disabled={generateCaseStudyMutation.isPending}
                    data-testid="button-generate-case-study-submit"
                  >
                    {generateCaseStudyMutation.isPending ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                        Generate
                      </>
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="endorsements" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold">{t('editor.endorsementsSection')}</h3>
                <p className="text-sm text-muted-foreground">Add testimonials and endorsements from colleagues</p>
              </div>
            </div>

            <Card className="p-6 space-y-4">
              <h4 className="text-sm font-medium">{t('editor.addEndorsement')}</h4>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="endorsement-name">{t('editor.endorserName')}</Label>
                  <Input
                    id="endorsement-name"
                    value={endorsementForm.name}
                    onChange={(e) => setEndorsementForm({ ...endorsementForm, name: e.target.value })}
                    placeholder="John Doe"
                    data-testid="input-endorsement-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endorsement-role">{t('editor.endorserTitle')}</Label>
                  <Input
                    id="endorsement-role"
                    value={endorsementForm.role}
                    onChange={(e) => setEndorsementForm({ ...endorsementForm, role: e.target.value })}
                    placeholder="Senior Engineer"
                    data-testid="input-endorsement-role"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endorsement-company">Company</Label>
                  <Input
                    id="endorsement-company"
                    value={endorsementForm.company}
                    onChange={(e) => setEndorsementForm({ ...endorsementForm, company: e.target.value })}
                    placeholder="Acme Corp"
                    data-testid="input-endorsement-company"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endorsement-platform">Platform</Label>
                  <Select value={endorsementForm.platform} onValueChange={(val) => setEndorsementForm({ ...endorsementForm, platform: val })}>
                    <SelectTrigger data-testid="select-endorsement-platform">
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                      <SelectItem value="Fiverr">Fiverr</SelectItem>
                      <SelectItem value="Twitter">Twitter</SelectItem>
                      <SelectItem value="Upwork">Upwork</SelectItem>
                      <SelectItem value="Google">Google</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Rating</Label>
                <StarRating
                  value={endorsementForm.rating}
                  onChange={(rating) => setEndorsementForm({ ...endorsementForm, rating })}
                  testIdPrefix="endorsement-rating"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endorsement-quote">{t('editor.endorsementText')}</Label>
                <Textarea
                  id="endorsement-quote"
                  value={endorsementForm.quote}
                  onChange={(e) => setEndorsementForm({ ...endorsementForm, quote: e.target.value })}
                  placeholder="A great collaborator..."
                  className="min-h-[80px] resize-none"
                  data-testid="input-endorsement-quote"
                />
              </div>
              <Button
                size="sm"
                onClick={() => {
                  if (!endorsementForm.name || !endorsementForm.quote) {
                    toast({ title: "Missing fields", description: "Name and quote are required", variant: "destructive" });
                    return;
                  }
                  addEndorsementMutation.mutate(endorsementForm);
                }}
                disabled={addEndorsementMutation.isPending}
                data-testid="button-add-endorsement"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                {addEndorsementMutation.isPending ? "Adding..." : t('editor.addEndorsement')}
              </Button>
            </Card>

            {endorsementsLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="h-5 w-1/3 mb-3" />
                    <Skeleton className="h-12 w-full" />
                  </Card>
                ))}
              </div>
            ) : endorsements && endorsements.length > 0 ? (
              <div className="space-y-4">
                {endorsements.map((endorsement) => (
                  <Card key={endorsement.id} className="p-5 space-y-3" data-testid={`card-endorsement-${endorsement.id}`}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <Quote className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium" data-testid={`text-endorsement-name-${endorsement.id}`}>{endorsement.name}</span>
                        {endorsement.role && (
                          <span className="text-sm text-muted-foreground" data-testid={`text-endorsement-role-${endorsement.id}`}>{endorsement.role}</span>
                        )}
                        {endorsement.company && (
                          <Badge variant="secondary" data-testid={`text-endorsement-company-${endorsement.id}`}>{endorsement.company}</Badge>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this endorsement?")) {
                            deleteEndorsementMutation.mutate(endorsement.id);
                          }
                        }}
                        data-testid={`button-delete-endorsement-${endorsement.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                    {(endorsement.platform || endorsement.rating) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {endorsement.platform && (
                          <Badge variant="outline" data-testid={`text-endorsement-platform-${endorsement.id}`}>{endorsement.platform}</Badge>
                        )}
                        {endorsement.rating && endorsement.rating > 0 && (
                          <div className="flex items-center gap-0.5" data-testid={`text-endorsement-rating-${endorsement.id}`}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star key={s} className={`w-3.5 h-3.5 ${s <= endorsement.rating! ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground italic" data-testid={`text-endorsement-quote-${endorsement.id}`}>
                      "{endorsement.quote}"
                    </p>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center space-y-3">
                <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">No endorsements yet. Add one above.</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="contact" className="space-y-6">
            <Card className="p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    placeholder="you@example.com"
                    data-testid="input-contact-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Phone</Label>
                  <Input
                    id="contactPhone"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="+1 234 567 890"
                    data-testid="input-contact-phone"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="websiteUrl">Website</Label>
                <Input
                  id="websiteUrl"
                  value={form.websiteUrl}
                  onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                  placeholder="https://yourwebsite.com"
                  data-testid="input-website"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="linkedinUrl">LinkedIn</Label>
                  <Input
                    id="linkedinUrl"
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/in/username"
                    data-testid="input-linkedin"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="githubUrl">GitHub</Label>
                  <Input
                    id="githubUrl"
                    value={form.githubUrl}
                    onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                    placeholder="https://github.com/username"
                    data-testid="input-github"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="twitterUrl">Twitter / X</Label>
                <Input
                  id="twitterUrl"
                  value={form.twitterUrl}
                  onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
                  placeholder="https://twitter.com/username"
                  data-testid="input-twitter"
                />
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="location" className="space-y-6">
            <Card className="p-6 space-y-5">
              <p className="text-sm text-muted-foreground">
                Add your location to display an interactive map on your public portfolio.
              </p>
              <div className="space-y-2">
                <Label htmlFor="locationName">{t('editor.location')}</Label>
                <Input
                  id="locationName"
                  value={form.locationName}
                  onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                  placeholder="San Francisco, CA"
                  data-testid="input-location-name"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="locationLat">Latitude</Label>
                  <Input
                    id="locationLat"
                    value={form.locationLat}
                    onChange={(e) => setForm({ ...form, locationLat: e.target.value })}
                    placeholder="37.7749"
                    data-testid="input-location-lat"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="locationLng">Longitude</Label>
                  <Input
                    id="locationLng"
                    value={form.locationLng}
                    onChange={(e) => setForm({ ...form, locationLng: e.target.value })}
                    placeholder="-122.4194"
                    data-testid="input-location-lng"
                  />
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card className="p-6 space-y-5">
              <div className="space-y-2">
                <Label>{t('editor.visibility')}</Label>
                <Select value={form.visibility} onValueChange={(val) => setForm({ ...form, visibility: val })}>
                  <SelectTrigger data-testid="select-visibility">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">{t('editor.publicSection')}</SelectItem>
                    <SelectItem value="private">{t('editor.privateSection')}</SelectItem>
                    <SelectItem value="link-only">Link Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('editor.theme')}</Label>
                <Select value={form.theme} onValueChange={(val) => setForm({ ...form, theme: val })}>
                  <SelectTrigger data-testid="select-theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="minimal">Minimal</SelectItem>
                    <SelectItem value="bold">Bold</SelectItem>
                    <SelectItem value="elegant">Elegant</SelectItem>
                    <SelectItem value="modern">Modern</SelectItem>
                    <SelectItem value="creative">Creative</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('editor.font')}</Label>
                <Select value={form.fontFamily} onValueChange={(val) => setForm({ ...form, fontFamily: val })}>
                  <SelectTrigger data-testid="select-font-family">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="serif">Serif</SelectItem>
                    <SelectItem value="sans">Sans</SelectItem>
                    <SelectItem value="mono">Mono</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="primaryColor"
                    value={form.primaryColor}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="w-10 h-10 rounded-md border cursor-pointer"
                    data-testid="input-primary-color"
                  />
                  <Input
                    value={form.primaryColor}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="w-32"
                    data-testid="input-primary-color-text"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('editor.coverImage')}</Label>
                <ImageUploadField
                  value={form.coverImageUrl}
                  onChange={(url) => setForm({ ...form, coverImageUrl: url })}
                  testIdPrefix="cover-image"
                  aspectHint="landscape"
                />
              </div>
              <div className="space-y-2">
                <Label>{t('editor.avatar')}</Label>
                <ImageUploadField
                  value={form.avatarUrl}
                  onChange={(url) => setForm({ ...form, avatarUrl: url })}
                  testIdPrefix="avatar"
                  aspectHint="square"
                />
              </div>
              <div className="space-y-2">
                <Label>Hero Video (MP4)</Label>
                <VideoUploadField
                  value={form.heroVideoUrl}
                  onChange={(url) => setForm({ ...form, heroVideoUrl: url })}
                  testIdPrefix="hero-video"
                />
              </div>
              <div className="space-y-2">
                <Label>Cursor Style</Label>
                <Select value={form.cursorStyle} onValueChange={(val) => setForm({ ...form, cursorStyle: val })}>
                  <SelectTrigger data-testid="select-cursor-style">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="spotlight">Spotlight</SelectItem>
                    <SelectItem value="trail">Trail</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>

            <Card className="p-6 space-y-5" data-testid="card-seo-score">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                <h3 className="font-semibold">SEO Score</h3>
              </div>
              {(() => {
                const { score, items } = calculateSeoScore();
                return (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm text-muted-foreground">Overall Score</span>
                        <span className="text-sm font-medium" data-testid="text-seo-score">{score}/100</span>
                      </div>
                      <Progress value={score} className="h-2" data-testid="progress-seo-score" />
                    </div>
                    <div className="space-y-2">
                      {items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2" data-testid={`seo-item-${idx}`}>
                          {item.met ? (
                            <Check className="w-4 h-4 text-green-500 shrink-0" />
                          ) : (
                            <X className="w-4 h-4 text-destructive shrink-0" />
                          )}
                          <span className={`text-sm ${item.met ? "text-muted-foreground" : ""}`}>
                            {item.label} ({item.points}pts)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </Card>
          </TabsContent>

          <TabsContent value="ctas" className="space-y-6">
            <Card className="p-4 flex gap-3 items-start" data-testid="card-cta-info">
              <Info className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium">{t('editor.ctaInfoTitle')}</p>
                <p className="text-sm text-muted-foreground">{t('editor.ctaInfoDesc')}</p>
              </div>
            </Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold">{t('editor.callToAction')}</h3>
                <p className="text-sm text-muted-foreground">{t('editor.ctaManageDesc')}</p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setShowCtaForm(true);
                  setEditingCtaId(null);
                  setCtaForm({ label: "", type: "hire", url: "", style: "default" });
                }}
                data-testid="button-add-cta"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                {t('editor.addCta')}
              </Button>
            </div>

            {showCtaForm && !editingCtaId && (
              <Card className="p-6 space-y-4" data-testid="card-cta-form">
                <h4 className="text-sm font-medium">New CTA</h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cta-label">{t('editor.ctaLabel')}</Label>
                    <Input
                      id="cta-label"
                      value={ctaForm.label}
                      onChange={(e) => setCtaForm({ ...ctaForm, label: e.target.value })}
                      placeholder={t('editor.hireMe')}
                      data-testid="input-cta-label"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cta-type">{t('editor.ctaType')}</Label>
                    <Select value={ctaForm.type} onValueChange={(val) => setCtaForm({ ...ctaForm, type: val })}>
                      <SelectTrigger data-testid="select-cta-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hire" data-testid="option-cta-type-hire">{t('editor.hireMe')}</SelectItem>
                        <SelectItem value="book" data-testid="option-cta-type-book">{t('editor.bookCall')}</SelectItem>
                        <SelectItem value="whatsapp" data-testid="option-cta-type-whatsapp">{t('editor.whatsapp')}</SelectItem>
                        <SelectItem value="contact" data-testid="option-cta-type-contact">{t('editor.contact')}</SelectItem>
                        <SelectItem value="buy" data-testid="option-cta-type-buy">{t('editor.buyNow')}</SelectItem>
                        <SelectItem value="follow" data-testid="option-cta-type-follow">{t('editor.follow')}</SelectItem>
                        <SelectItem value="custom" data-testid="option-cta-type-custom">{t('editor.custom')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cta-url">{t('editor.ctaUrl')}</Label>
                    <Input
                      id="cta-url"
                      value={ctaForm.url}
                      onChange={(e) => setCtaForm({ ...ctaForm, url: e.target.value })}
                      placeholder={getCtaUrlPlaceholder(ctaForm.type)}
                      data-testid="input-cta-url"
                    />
                    {ctaForm.type === "whatsapp" && (
                      <p className="text-xs text-muted-foreground">{t('editor.whatsappHint')}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cta-style">Style</Label>
                    <Select value={ctaForm.style} onValueChange={(val) => setCtaForm({ ...ctaForm, style: val })}>
                      <SelectTrigger data-testid="select-cta-style">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default" data-testid="option-cta-style-default">Default</SelectItem>
                        <SelectItem value="primary" data-testid="option-cta-style-primary">Primary</SelectItem>
                        <SelectItem value="outline" data-testid="option-cta-style-outline">Outline</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!ctaForm.label || !ctaForm.url) {
                        toast({ title: "Missing fields", description: "Label and URL are required", variant: "destructive" });
                        return;
                      }
                      addCtaMutation.mutate({
                        ...ctaForm,
                        sortOrder: ctas?.length || 0,
                        enabled: true,
                      });
                    }}
                    disabled={addCtaMutation.isPending}
                    data-testid="button-save-cta"
                  >
                    {addCtaMutation.isPending ? "Adding..." : t('editor.saveChanges')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShowCtaForm(false);
                      setCtaForm({ label: "", type: "hire", url: "", style: "default" });
                    }}
                    data-testid="button-cancel-cta"
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {ctasLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="h-5 w-1/3 mb-3" />
                    <Skeleton className="h-12 w-full" />
                  </Card>
                ))}
              </div>
            ) : ctas && ctas.length > 0 ? (
              <div className="space-y-4">
                {[...ctas].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((cta) => (
                  <Card key={cta.id} className="p-5 space-y-3" data-testid={`card-cta-${cta.id}`}>
                    {editingCtaId === cta.id ? (
                      <div className="space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>{t('editor.ctaLabel')}</Label>
                            <Input
                              value={ctaForm.label}
                              onChange={(e) => setCtaForm({ ...ctaForm, label: e.target.value })}
                              data-testid={`input-cta-edit-label-${cta.id}`}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>{t('editor.ctaType')}</Label>
                            <Select value={ctaForm.type} onValueChange={(val) => setCtaForm({ ...ctaForm, type: val })}>
                              <SelectTrigger data-testid={`select-cta-edit-type-${cta.id}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="hire">{t('editor.hireMe')}</SelectItem>
                                <SelectItem value="book">{t('editor.bookCall')}</SelectItem>
                                <SelectItem value="buy">{t('editor.buyNow')}</SelectItem>
                                <SelectItem value="follow">Follow</SelectItem>
                                <SelectItem value="custom">{t('editor.custom')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>{t('editor.ctaUrl')}</Label>
                            <Input
                              value={ctaForm.url}
                              onChange={(e) => setCtaForm({ ...ctaForm, url: e.target.value })}
                              data-testid={`input-cta-edit-url-${cta.id}`}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Style</Label>
                            <Select value={ctaForm.style} onValueChange={(val) => setCtaForm({ ...ctaForm, style: val })}>
                              <SelectTrigger data-testid={`select-cta-edit-style-${cta.id}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="default">Default</SelectItem>
                                <SelectItem value="primary">Primary</SelectItem>
                                <SelectItem value="outline">Outline</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              updateCtaMutation.mutate({
                                id: cta.id,
                                data: ctaForm,
                              });
                            }}
                            disabled={updateCtaMutation.isPending}
                            data-testid={`button-save-cta-edit-${cta.id}`}
                          >
                            {updateCtaMutation.isPending ? t('editor.saving') : t('editor.saveChanges')}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingCtaId(null);
                              setCtaForm({ label: "", type: "hire", url: "", style: "default" });
                            }}
                            data-testid={`button-cancel-cta-edit-${cta.id}`}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {getCtaTypeIcon(cta.type)}
                          <div className="min-w-0">
                            <span className="font-medium" data-testid={`text-cta-label-${cta.id}`}>{cta.label}</span>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="secondary" data-testid={`text-cta-type-${cta.id}`}>{ctaTypeLabels[cta.type] || cta.type}</Badge>
                              <span className="text-sm text-muted-foreground truncate" data-testid={`text-cta-url-${cta.id}`}>{cta.url}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={cta.enabled}
                            onCheckedChange={(checked) => {
                              updateCtaMutation.mutate({
                                id: cta.id,
                                data: { enabled: checked },
                              });
                            }}
                            data-testid={`switch-cta-enabled-${cta.id}`}
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setEditingCtaId(cta.id);
                              setShowCtaForm(false);
                              setCtaForm({
                                label: cta.label,
                                type: cta.type,
                                url: cta.url,
                                style: cta.style,
                              });
                            }}
                            data-testid={`button-edit-cta-${cta.id}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              if (confirm("Delete this CTA?")) {
                                deleteCtaMutation.mutate(cta.id);
                              }
                            }}
                            data-testid={`button-delete-cta-${cta.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center space-y-3">
                <Link2 className="w-8 h-8 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">No CTAs yet. Add one to get started.</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="feedback" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold">Client Feedback</h3>
                <p className="text-sm text-muted-foreground">Generate review links and manage feedback pins</p>
              </div>
              <Button
                size="sm"
                onClick={() => generateReviewTokenMutation.mutate()}
                disabled={generateReviewTokenMutation.isPending}
                data-testid="button-generate-review-link"
              >
                {generateReviewTokenMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Link2 className="w-3.5 h-3.5 mr-1.5" />
                )}
                Generate Review Link
              </Button>
            </div>

            {reviewUrl && (
              <Card className="p-4 space-y-2" data-testid="card-review-url">
                <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Review URL</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={reviewUrl}
                    readOnly
                    className="flex-1"
                    data-testid="input-review-url"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(reviewUrl);
                      toast({ title: "Copied", description: "Review URL copied to clipboard" });
                    }}
                    data-testid="button-copy-review-url"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            )}

            {feedbackPinsLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="h-5 w-1/3 mb-3" />
                    <Skeleton className="h-12 w-full" />
                  </Card>
                ))}
              </div>
            ) : feedbackPinsData && feedbackPinsData.length > 0 ? (
              <div className="space-y-4">
                {feedbackPinsData.map((pin) => (
                  <Card key={pin.id} className="p-5 space-y-2" data-testid={`card-feedback-pin-${pin.id}`}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium" data-testid={`text-feedback-author-${pin.id}`}>{pin.authorName}</span>
                        <Badge variant="secondary" data-testid={`text-feedback-position-${pin.id}`}>
                          ({pin.xPercent}%, {pin.yPercent}%)
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        {pin.createdAt && (
                          <span className="text-xs text-muted-foreground" data-testid={`text-feedback-date-${pin.id}`}>
                            {new Date(pin.createdAt).toLocaleDateString()}
                          </span>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            if (confirm("Delete this feedback pin?")) {
                              deleteFeedbackPinMutation.mutate(pin.id);
                            }
                          }}
                          data-testid={`button-delete-feedback-pin-${pin.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground" data-testid={`text-feedback-comment-${pin.id}`}>
                      {pin.comment}
                    </p>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center space-y-3">
                <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">No feedback pins yet. Generate a review link and share it with clients.</p>
              </Card>
            )}
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
}
