import { useUniverse } from "@/store/universe";
import { api } from "@/lib/api";
import { foldLayout } from "@/lib/layout";

/**
 * Crea una nuova molecola nell'universo corrente. Se una molecola è selezionata,
 * la nuova nasce già collegata ad essa. Aggiorna lo store ottimisticamente.
 */
export async function addMolecule() {
  const { projectId, selectedId } = useUniverse.getState();
  if (!projectId) return;

  const { topic } = await api.createTopic({
    projectId,
    title: "Nuovo argomento",
    bondTo: selectedId ?? undefined,
  });

  const store = useUniverse.getState();
  store.addTopic(topic);
  if (selectedId) {
    useUniverse.setState((s) => ({
      bonds: [
        ...s.bonds,
        { id: `tmp-${topic.id}`, sourceId: selectedId, targetId: topic.id },
      ],
    }));
  }
  store.select(topic.id);
  return topic;
}

/**
 * Ripiega la struttura in una forma compatta tipo proteica (force-directed),
 * aggiorna lo store, persiste le posizioni e ricentra la vista.
 */
export async function foldStructure() {
  const { topics, bonds } = useUniverse.getState();
  if (topics.length < 2) return;

  const updates = foldLayout(topics, bonds);
  useUniverse.getState().setPositions(updates);
  useUniverse.getState().requestFit();

  try {
    await api.savePositions(updates);
  } catch {
    /* le posizioni restano comunque applicate localmente */
  }
}
