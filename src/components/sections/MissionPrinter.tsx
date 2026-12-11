import ReceiptPrinter from "../lab/ReceiptPrinter/ReceiptPrinter";
import { missionLog, missionReceipt, missionStatus } from "./mission";

const LOG = missionLog();

/** Chapter 05's mission log: the receipt printer, printing each role from the résumé. Loaded on demand. */
export default function MissionPrinter() {
  return <ReceiptPrinter items={LOG} lines={missionReceipt} stamp={missionStatus} label="Mission" />;
}
