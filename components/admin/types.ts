import type {
  Category,
  Closure,
  EventItem,
  GalleryItem,
  Hours,
  MenuItem,
  Peak,
  Rating,
  Reservation,
  Review,
  Settings,
  StoryPhoto,
  Ritual,
  TeamMember,
} from "@/lib/types";

export type AdminData = {
  admin: string;
  settings: Settings;
  hours: Hours[];
  closures: Closure[];
  categories: Category[];
  items: MenuItem[];
  gallery: GalleryItem[];
  peaks: Peak[];
  storyPhotos: StoryPhoto[];
  events: EventItem[];
  reviews: Review[];
  ratings: Rating[];
  reservations: Reservation[];
  rituals: Ritual[];
  team: TeamMember[];
};

export type SectionProps = {
  data: AdminData;
  setData: (d: AdminData) => void;
  reload: () => Promise<void>;
  go: (id: string) => void;
};
