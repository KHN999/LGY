import { useState } from "react";
import { ymdLabel } from "@/lib/staff-date";
import { DateSheet } from "./date-sheet";
import { Chip, Row } from "./ui";

/** "All days / one day" filter for history lists. */
export function DateFilter({ value, onChange }: { value: string | null; onChange: (ymd: string | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Row>
      <Chip label={value ? ymdLabel(value) : "ရက်အားလုံး"} on={!!value} onPress={() => setOpen(true)} />
      {value && <Chip label="ရက်အားလုံး" onPress={() => onChange(null)} />}
      <DateSheet open={open} value={value} onPick={onChange} onClose={() => setOpen(false)} allowAll />
    </Row>
  );
}
