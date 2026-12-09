"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Container,
  Section,
  SectionHeading,
} from "@/components/layout/Container";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  toast,
} from "@/components/ui";
import { PropertyImagePicker, type PickedImage } from "@/components/property/PropertyImagePicker";
import { PropertyVideoPicker } from "@/components/property/PropertyVideoPicker";
import { propertyApi } from "@/lib/api/property";
import { PROPERTY_TYPES, RENTAL_TERMS, type PropertyType, type RentalTerm } from "@/lib/api/schemas";

export default function LawyerUploadPropertyPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState<PickedImage[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [propertyName, setPropertyName] = useState("");
  const [landlordName, setLandlordName] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [apartmentType, setApartmentType] = useState<PropertyType>("flat");
  const [rentalTerm, setRentalTerm] = useState<RentalTerm>("yearly");
  const term = RENTAL_TERMS.find((option) => option.value === rentalTerm) ?? RENTAL_TERMS[0];

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!propertyName || !landlordName || !price || !location) {
      toast.error("Missing fields", { description: "Please fill in all required fields." });
      return;
    }

    if (images.length === 0) {
      toast.error("Add a photo", { description: "Add at least one photo of the property." });
      return;
    }

    try {
      setIsLoading(true);

      await propertyApi.create({
        title: propertyName,
        description: `Verified listing submitted on behalf of the property owner ${landlordName} by their legal representative.`,
        price: Number(price),
        rentalTerm,
        type: apartmentType,
        bedrooms: 2,
        bathrooms: 2,
        address: location,
        city: "Ilorin",
        state: "Kwara",
        university: "unilorin",
        availableDate: new Date().toISOString().split("T")[0],
        amenities: ["Prepaid meter", "Water borehole", "Gated compound"],
        contactName: landlordName,
      }, images.map((image) => image.file), video);

      toast.success("Listing submitted", {
        description: "The property listing has been submitted successfully and is pending review.",
      });
      router.push("/lawyer");
    } catch (error: unknown) {
      toast.error("Submission failed", {
        description: error instanceof Error ? error.message : "An error occurred while uploading the property.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main>
      <Section>
        <Container size="narrow" className="flex flex-col gap-8">
          <SectionHeading
            eyebrow="Lawyer"
            title="Upload a listing"
            lead="Submit a long-term home or a shortlet on behalf of a landlord."
          />

          <Card>
            <CardHeader>
              <CardTitle>Property Information</CardTitle>
            </CardHeader>

            <CardBody>
              <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-5"
              >
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="propertyName"
                    className="text-sm font-medium text-ink-800"
                  >
                    Property Name
                  </label>

                  <input
                    id="propertyName"
                    value={propertyName}
                    onChange={(event) =>
                      setPropertyName(event.target.value)
                    }
                    className="h-11 rounded-field border border-ink-200 px-4 text-sm"
                    placeholder="Enter property name"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="landlordName"
                    className="text-sm font-medium text-ink-800"
                  >
                    Landlord Name
                  </label>

                  <input
                    id="landlordName"
                    value={landlordName}
                    onChange={(event) =>
                      setLandlordName(event.target.value)
                    }
                    className="h-11 rounded-field border border-ink-200 px-4 text-sm"
                    placeholder="Enter landlord name"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="rental-term" className="text-sm font-medium text-ink-800">
                      How is it let?
                    </label>
                    <select
                      id="rental-term"
                      value={rentalTerm}
                      onChange={(event) => setRentalTerm(event.target.value as RentalTerm)}
                      className="h-11 rounded-field border border-ink-200 bg-white px-4 text-sm"
                    >
                      {RENTAL_TERMS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="apartment-type" className="text-sm font-medium text-ink-800">
                      Apartment type
                    </label>
                    <select
                      id="apartment-type"
                      value={apartmentType}
                      onChange={(event) => setApartmentType(event.target.value as PropertyType)}
                      className="h-11 rounded-field border border-ink-200 bg-white px-4 text-sm"
                    >
                      {PROPERTY_TYPES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="price"
                    className="text-sm font-medium text-ink-800"
                  >
                    {term.priceLabel}
                  </label>

                  <input
                    id="price"
                    type="number"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    className="h-11 rounded-field border border-ink-200 px-4 text-sm"
                    placeholder="Enter price"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="location"
                    className="text-sm font-medium text-ink-800"
                  >
                    Location
                  </label>

                  <input
                    id="location"
                    value={location}
                    onChange={(event) =>
                      setLocation(event.target.value)
                    }
                    className="h-11 rounded-field border border-ink-200 px-4 text-sm"
                    placeholder="Enter location"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium text-ink-800">Photos</p>
                  <PropertyImagePicker images={images} onChange={setImages} disabled={isLoading} />
                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm font-medium text-ink-800">Video (optional)</p>
                    <PropertyVideoPicker video={video} onChange={setVideo} disabled={isLoading} />
                  </div>
                </div>

                <Button type="submit" isLoading={isLoading} loadingText="Submitting...">
                  Submit listing
                </Button>
              </form>
            </CardBody>
          </Card>
        </Container>
      </Section>
    </main>
  );
}