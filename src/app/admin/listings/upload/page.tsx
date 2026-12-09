"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { PropertyImagePicker, type PickedImage } from "@/components/property/PropertyImagePicker";
import { PropertyVideoPicker } from "@/components/property/PropertyVideoPicker";
import { Alert, Button, Card, FormField, Input, Select, Textarea, toast } from "@/components/ui";
import { universities } from "@/config/site";
import { propertyApi } from "@/lib/api/property";
import { PROPERTY_TYPES, RENTAL_TERMS, propertyInputSchema } from "@/lib/api/schemas";
import { todayDateInputValue } from "@/lib/utils/format";

const adminUploadSchema = propertyInputSchema
  .omit({ amenities: true, contactName: true, contactPhone: true, contactEmail: true })
  .extend({
    amenities: z.string().max(1000).optional(),
    contactName: z.string().trim().min(2, "Enter the host or property contact name").max(120),
    contactPhone: z.string().trim().regex(/^(\+234|0)[789]\d{9}$/, "Enter a valid Nigerian phone number"),
    contactEmail: z
      .union([z.literal(""), z.string().trim().email("Enter a valid email address").max(254)])
      .optional()
      .transform((email) => email || undefined),
  });

type AdminUploadValues = z.input<typeof adminUploadSchema>;
type AdminUploadOutput = z.output<typeof adminUploadSchema>;

export default function AdminUploadListingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [images, setImages] = useState<PickedImage[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [imagesError, setImagesError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AdminUploadValues, unknown, AdminUploadOutput>({
    resolver: zodResolver(adminUploadSchema),
    mode: "onBlur",
    defaultValues: {
      rentalTerm: "yearly",
      listedAs: "landlord",
      availableDate: todayDateInputValue(),
      bedrooms: 1,
      bathrooms: 1,
      amenities: "",
      contactEmail: "",
    },
  });
  const rentalTerm = useWatch({ control, name: "rentalTerm" }) ?? "yearly";
  const term = RENTAL_TERMS.find((option) => option.value === rentalTerm) ?? RENTAL_TERMS[0];
  const shortlet = rentalTerm === "shortlet";

  const mutation = useMutation({
    mutationFn: ({ amenities, ...values }: AdminUploadOutput) =>
      propertyApi.create(
        {
          ...values,
          university: values.university || undefined,
          contactEmail: values.contactEmail || undefined,
          amenities: (amenities ?? "").split(",").map((item) => item.trim()).filter(Boolean),
        },
        images.map((image) => image.file),
        video,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
      void queryClient.invalidateQueries({ queryKey: ["properties"] });
      toast.success("Listing submitted", { description: "The listing is now pending verification." });
      router.push("/admin/listings?status=pending");
    },
    onError: (error: Error) => toast.error("Submission failed", { description: error.message }),
  });

  const submit = (values: AdminUploadOutput) => {
    if (images.length === 0) {
      setImagesError("Add at least one photo of the property.");
      return;
    }
    mutation.mutate(values);
  };

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Upload a listing"
        lead="Add any apartment type as a yearly rental or shortlet. Listings added by WALE start pending verification."
      />
      <Card className="p-5 sm:p-7">
        <form
          onSubmit={handleSubmit(submit, () => {
            if (images.length === 0) setImagesError("Add at least one photo of the property.");
          })}
          noValidate
          className="flex flex-col gap-6"
        >
          {mutation.isError && <Alert tone="danger" title="Submission failed">{mutation.error.message}</Alert>}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-ink-800">Rental term</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {RENTAL_TERMS.map((option) => (
                <label key={option.value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-200 p-4 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                  <input type="radio" value={option.value} {...register("rentalTerm")} className="mt-1 accent-brand-600" />
                  <span className="text-sm font-semibold text-ink-900">{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <FormField label="Property title" required error={errors.title?.message}>
            {(field) => <Input {...field} {...register("title")} />}
          </FormField>
          <FormField label="Description" required error={errors.description?.message}>
            {(field) => <Textarea {...field} {...register("description")} />}
          </FormField>

          <div className="grid gap-5 md:grid-cols-2">
            <FormField label={term.priceLabel} required error={errors.price?.message}>
              {(field) => <Input {...field} {...register("price")} type="number" min={1} inputMode="numeric" />}
            </FormField>
            <FormField label="Apartment type" required error={errors.type?.message}>
              {(field) => (
                <Select {...field} {...register("type")} defaultValue="">
                  <option value="" disabled>Select type</option>
                  {PROPERTY_TYPES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label="Bedrooms" required error={errors.bedrooms?.message}>
              {(field) => <Input {...field} {...register("bedrooms")} type="number" min={0} />}
            </FormField>
            <FormField label="Bathrooms" required error={errors.bathrooms?.message}>
              {(field) => <Input {...field} {...register("bathrooms")} type="number" min={1} />}
            </FormField>
          </div>

          <FormField label="Full address" required error={errors.address?.message}>
            {(field) => <Input {...field} {...register("address")} />}
          </FormField>
          <div className="grid gap-5 md:grid-cols-2">
            <FormField label="City" required error={errors.city?.message}>
              {(field) => <Input {...field} {...register("city")} />}
            </FormField>
            <FormField label="State" required error={errors.state?.message}>
              {(field) => <Input {...field} {...register("state")} />}
            </FormField>
            <FormField label="Nearby university" error={errors.university?.message}>
              {(field) => (
                <Select {...field} {...register("university")} defaultValue="">
                  <option value="">Not near a listed university</option>
                  {universities.map((university) => <option key={university.id} value={university.id}>{university.name}</option>)}
                </Select>
              )}
            </FormField>
            <FormField label={shortlet ? "Bookable from" : "Available from"} required error={errors.availableDate?.message}>
              {(field) => <Input {...field} {...register("availableDate")} type="date" />}
            </FormField>
          </div>
          <FormField label="Amenities" hint="Separate amenities with commas." error={errors.amenities?.message}>
            {(field) => <Input {...field} {...register("amenities")} placeholder="e.g. Wi-Fi, water, security" />}
          </FormField>

          <fieldset className="flex flex-col gap-4 rounded-xl border border-ink-200 p-4">
            <legend className="px-1 text-sm font-semibold text-ink-800">Host contact shown to renters</legend>
            <FormField label="Contact name" required error={errors.contactName?.message}>
              {(field) => <Input {...field} {...register("contactName")} />}
            </FormField>
            <FormField label="Contact phone" required error={errors.contactPhone?.message}>
              {(field) => <Input {...field} {...register("contactPhone")} type="tel" placeholder="08012345678" />}
            </FormField>
            <FormField label="Contact email" error={errors.contactEmail?.message}>
              {(field) => <Input {...field} {...register("contactEmail")} type="email" />}
            </FormField>
          </fieldset>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-ink-800">Photos <span className="text-danger">*</span></p>
            <PropertyImagePicker
              images={images}
              onChange={(next) => {
                setImages(next);
                if (next.length) setImagesError("");
              }}
              error={imagesError}
              disabled={mutation.isPending}
            />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-ink-800">Video (optional)</p>
            <PropertyVideoPicker video={video} onChange={setVideo} disabled={mutation.isPending} />
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" tone="outline" onClick={() => router.push("/admin/listings")} disabled={mutation.isPending}>Cancel</Button>
            <Button type="submit" isLoading={mutation.isPending} loadingText="Submitting…">
              {shortlet ? "Submit shortlet" : "Submit property"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
