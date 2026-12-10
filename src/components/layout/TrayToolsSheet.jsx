import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';

// Mobile bottom sheet for TrayTools. Split into its own file so the drawer
// library (vaul) is only downloaded on phones, via React.lazy in TrayTools.
export default function TrayToolsSheet({ open, onOpenChange, tools, tool, campaignId, onSelect, onBack }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
        <div className="px-4 pb-8 pt-2 max-h-[80vh] overflow-y-auto">
          {!tool ? (
            <>
              <DrawerTitle className="text-sm font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 mb-3 px-1">Tools</DrawerTitle>
              <div className="grid grid-cols-2 gap-2">
                {tools.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={() => onSelect(id)}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/40 hover:bg-amber-500/5 transition-colors"
                  >
                    <Icon className="w-6 h-6 text-amber-500" />
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">{label}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-3">
                <button onClick={onBack} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
                  <ChevronLeft className="w-4 h-4" /> Tools
                </button>
                <DrawerTitle className="ml-auto text-sm font-semibold text-zinc-700 dark:text-zinc-300">{tool.label}</DrawerTitle>
              </div>
              <div>{tool.render(campaignId)}</div>
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
