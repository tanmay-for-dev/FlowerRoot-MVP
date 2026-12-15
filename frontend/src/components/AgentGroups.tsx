import { useState } from 'react';
import { supabase, type Agent } from '../services/accountApi';
export type Group = { name: string; ids: string[] };
export function readGroups(raw: unknown, agents: Agent[]): Group[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((g) => {
    if (typeof g?.name !== 'string' || !g.name.trim() || !Array.isArray(g.ids))
      return [];
    const ids = agents.filter((a) => g.ids.includes(a.id)).map((a) => a.id);
    return ids.length ? [{ name: g.name, ids }] : [];
  });
}
export function GroupEditor({
  agents,
  groups,
  current,
  close,
  saved,
}: {
  agents: Agent[];
  groups: Group[];
  current?: Group;
  close: () => void;
  saved: (name: string) => void;
}) {
  const [name, setName] = useState(current?.name || ''),
    [ids, setIds] = useState(current?.ids || []),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [remove, setRemove] = useState(false);
  async function save(deleting: boolean) {
    const value = name.trim();
    const next = groups.filter((g) => g.name !== current?.name);
    if (!deleting) {
      if (next.some((g) => g.name.toLowerCase() === value.toLowerCase()))
        return setError('Choose a different group name.');
      next.push({ name: value, ids });
    }
    if (
      !deleting &&
      new TextEncoder().encode(JSON.stringify(next)).length > 2048
    )
      return setError(
        'Group storage is full. Shorten names or remove an unused group.',
      );
    setBusy(true);
    try {
      const result = await supabase.auth.updateUser({
        data: { flowerroot_groups: next },
      });
      if (result.error) throw result.error;
      saved(deleting ? '' : value);
    } catch {
      setError('Could not save this group. Please try again.');
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-label="Agent group"
      className="m-auto w-[min(420px,92vw)] rounded-xl p-6 backdrop:bg-black/30"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !remove && ids.length >= 1 && name.trim()) save(false);
        }}
      >
        <h2 className="font-semibold text-lg">
          {current ? 'Edit group' : 'Create agent group'}
        </h2>
        <fieldset disabled={busy} className="text-sm">
          {remove ? (
            <p className="py-5">
              Remove {current?.name} from your dashboard? All agents and their
              activity will remain.
            </p>
          ) : (
            <>
              <label className="block mt-5">
                Group name
                <input
                  required
                  maxLength={48}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 w-full border border-zinc-300 rounded-lg px-3 py-2"
                />
              </label>
              <p className="mt-5 mb-2 text-zinc-600">Select agents</p>
              {agents.map((a) => (
                <label className="flex gap-2 py-2" key={a.id}>
                  <input
                    className="accent-[#005d42]"
                    type="checkbox"
                    checked={ids.includes(a.id)}
                    onChange={(e) =>
                      setIds(
                        e.target.checked
                          ? [...ids, a.id]
                          : ids.filter((id) => id !== a.id),
                      )
                    }
                  />
                  {a.name}
                </label>
              ))}
            </>
          )}
          {error && (
            <p role="alert" className="text-red-700 mt-2">
              {error}
            </p>
          )}
          <div className="flex gap-4 items-center mt-6">
            {current && !remove && (
              <button
                type="button"
                className="text-red-700"
                onClick={() => setRemove(true)}
              >
                Delete group
              </button>
            )}
            <button type="button" className="ml-auto" onClick={close}>
              Cancel
            </button>
            {remove ? (
              <button
                type="button"
                className="text-red-700"
                onClick={() => save(true)}
              >
                Confirm deletion
              </button>
            ) : (
              <button
                disabled={ids.length < 1 || !name.trim()}
                className="rounded-lg bg-[#005d42] text-white px-3 py-2 disabled:opacity-40"
              >
                Save group
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
