import api from "../api/client";
import { toast } from "react-toastify";
export default async function openResume(path) {
  if (!/^\/api\/employer\/applications\/\d+\/resume$/.test(path))
    return toast.error("Resume unavailable.");
  const tab = window.open("about:blank", "_blank");
  if (!tab) return toast.info("Allow pop-ups to open resumes.");
  tab.opener = null;
  try {
    const { data } = await api.get(path, { responseType: "blob" });
    if (!data.type.includes("application/json")) {
      const objectUrl = URL.createObjectURL(data);
      tab.location.replace(objectUrl);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      return;
    }
    const link = JSON.parse(await data.text());
    if (new URL(link.url).protocol !== "https:") throw Error();
    tab.location.replace(link.url);
  } catch {
    tab.close();
    toast.error("Resume could not be opened.");
  }
}
