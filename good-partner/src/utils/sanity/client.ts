import { createClient } from "@sanity/client";

export const client = createClient({
  projectId: "vc59pevj",
  dataset: "production",
  apiVersion: "2026-05-15",
  token: 'skzf5H7cNo2GbsZLEvDMGSuDKt5CbsGKjNJiSw01EXVVd8fmhMniiX9fYXa01Gez9mHppvwf2CyxNepSPJlurWpU5BOHfVJj978sEKTDvmOhoeH1B9H9RDSPHdKPmSFcrl1RqJt5KbX45ZUdQnXa4TnHiI91tGuRr7TXFhtR1Luxw9KvNaON',
  useCdn: false,
});