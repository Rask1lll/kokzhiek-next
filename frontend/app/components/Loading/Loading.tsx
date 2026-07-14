import style from "./Loading.module.css";
import { PiSpinnerGap } from "react-icons/pi";

export default function Loading() {
  return <PiSpinnerGap className={`w-full h-full ${style.loading}`} />;
}
