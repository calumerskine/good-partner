import { useQuery } from "react-query";
import {
  fetchProfilePage,
  fetchTodayPage,
  profilePageQueryKey,
  todayPageQueryKey,
} from "@/utils/sanity/api/pages";

export function useTodayPage() {
  return useQuery(todayPageQueryKey, fetchTodayPage);
}

export function useProfilePage() {
  return useQuery(profilePageQueryKey, fetchProfilePage);
}
