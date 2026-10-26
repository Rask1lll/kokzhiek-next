import { PiSpinnerGap } from "react-icons/pi";
import style from "./Loading.module.css";

export function Loading() {
  return <PiSpinnerGap className={`w-full h-full ${style.loading}`} />;
}
