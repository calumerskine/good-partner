import { useQuery } from "react-query";
import {
  fetchProfilePage,
  profilePageQueryKey,
} from "@/utils/sanity/api/pages";

export function useProfilePage() {
  return useQuery(profilePageQueryKey, fetchProfilePage);
}
