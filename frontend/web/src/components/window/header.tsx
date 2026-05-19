import { FrameAction } from "./actions";

export const Header = () => {
  return (
    <header className="bg-slate-50">
      <div className="flex p-1.5 justify-between items-center">
        <span>nemo</span>
        <div className="flex items-center gap-1.5">
          <FrameAction type="Min" className="text-zinc-600" />
          <FrameAction type="ToggleMax" className="text-zinc-600" />
          <FrameAction
            type="Close"
            className="text-zinc-50 bg-red-700 hover:bg-red-500 p-0.5"
          />
        </div>
      </div>
    </header>
  );
};
