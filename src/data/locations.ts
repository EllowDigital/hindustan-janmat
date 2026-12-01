/** Indian states/UTs and Uttar Pradesh cities used for article location tagging and filters. */
export const UP = "Uttar Pradesh";
export const indianStates = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana",
  "Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur",
  "Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana",
  "Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry",
] as const;
export const upCities = [
  "Lucknow","Kanpur","Varanasi","Prayagraj","Agra","Ghaziabad","Noida","Meerut","Bareilly","Aligarh",
  "Moradabad","Gorakhpur","Saharanpur","Jhansi","Ayodhya","Mathura","Firozabad","Muzaffarnagar",
  "Shahjahanpur","Rampur","Etawah","Mirzapur","Bulandshahr","Sitapur","Hardoi","Unnao","Rae Bareli",
  "Sultanpur","Azamgarh","Jaunpur","Ballia","Basti","Gonda","Bahraich","Banda","Lakhimpur Kheri",
  "Mainpuri","Etah","Fatehpur","Pratapgarh","Deoria","Ghazipur","Amroha","Hapur","Bijnor","Budaun",
] as const;
export type LocationScope = "none" | "state" | "city";
export function locationLabel(state?: string | null, city?: string | null) {
  return [city, state].filter(Boolean).join(", ");
}
