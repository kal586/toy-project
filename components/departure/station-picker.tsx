"use client";

import { CaretUpDownIcon, CheckIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { stationLabel } from "@/lib/crowd/client/station-label";
import type { Station } from "@/lib/crowd/types";

type StationPickerProps = {
  stations: readonly Station[];
  /** 지금 정해진 출발역 이름. */
  value: string | null;
  onSelect: (station: Station) => void;
  disabled?: boolean;
};

/** 역 이름을 검색해 출발역을 고르는 콤보박스. */
export function StationPicker({ stations, value, onSelect, disabled }: StationPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="w-full justify-between normal-case tracking-normal"
          />
        }
      >
        {value ? stationLabel(value) : "역 이름 검색"}
        <CaretUpDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) min-w-64 gap-0 p-0">
        <Command>
          <CommandInput placeholder="역 이름을 입력하세요" />
          <CommandList>
            <CommandEmpty>찾는 역이 없습니다.</CommandEmpty>
            <CommandGroup>
              {stations.map((station) => (
                <CommandItem
                  key={station.name}
                  value={station.name}
                  keywords={station.lines}
                  data-checked={station.name === value}
                  onSelect={() => {
                    onSelect(station);
                    setOpen(false);
                  }}
                >
                  <span>{station.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {station.lines.join(" · ")}
                  </span>
                  {station.name === value && <CheckIcon className="size-3.5" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
