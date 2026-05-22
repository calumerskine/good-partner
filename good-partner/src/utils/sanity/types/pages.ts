export type Page = {
  _id: string;
  title: string;
  subtitle: string;
};

export type TodayPage = Page & {
  _type: "todayPage";
  actionTitle: string;
};

export type ProfilePage = Page & {
  _type: "profilePage";
};
