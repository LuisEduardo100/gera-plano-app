import { useEffect, useRef, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import type {
  BnccMatematica,
  UnidadeTematica,
  ObjetoDeConhecimento,
  Habilidade,
} from '@/types/bncc';
import bnccMatData from '@/data/bncc_mat.json';

/**
 * SearchableSelect
 * Combobox com input interno (Command + Popover) que se comporta como um Select pesquisável.
 */
function SearchableSelect({
  label,
  placeholder,
  value,
  onChange,
  options,
  disabled,
  emptyMessage = 'Nenhuma opção encontrada',
}: {
  label?: string;
  placeholder: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  emptyMessage?: string;
}) {
  const [open, setOpen] = useState(false);

  const current = options.find((o) => o.value === value);

  return (
    <div className="grid gap-1.5">
      {label && <Label>{label}</Label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={disabled}
          >
            {current ? (
              current.label
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <span className="ml-2 opacity-60">▾</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="p-0 w-[--radix-popover-trigger-width]"
          align="start"
        >
          <Command shouldFilter={true}>
            <CommandInput placeholder={`Buscar...`} />
            <CommandList>
              <CommandEmpty>{emptyMessage}</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={`${opt.label} ${opt.value}`}
                    onSelect={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    {opt.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

// =========================
//  A P P  (lógica mantida + ajustes solicitados)
// =========================

const dadosMat: BnccMatematica = bnccMatData;

function App() {
  const [anoSelecionado, setAnoSelecionado] = useState<string>('');
  const [unidadeSelecionada, setUnidadeSelecionada] = useState<string>('');
  const [objetoSelecionado, setObjetoSelecionado] = useState<string>('');
  const [habilidadesSelecionadas, setHabilidadesSelecionadas] = useState<
    string[]
  >(['']);

  const [unidadesDisponiveis, setUnidadesDisponiveis] = useState<
    UnidadeTematica[]
  >([]);
  const [objetosDisponiveis, setObjetosDisponiveis] = useState<
    ObjetoDeConhecimento[]
  >([]);
  const [habilidadesDisponiveis, setHabilidadesDisponiveis] = useState<
    Habilidade[]
  >([]);
  const [listaMestraHabilidades, setListaMestraHabilidades] = useState<
    Habilidade[]
  >([]);
  const [listaMestraObjetos, setListaMestraObjetos] = useState<
    ObjetoDeConhecimento[]
  >([]);

  const isReverseSearching = useRef(false);

  // 1) Atualiza dados ao mudar o ANO (carrega todas as unidades, objetos e habilidades do ano)
  useEffect(() => {
    if (!anoSelecionado) {
      resetTudo();
      return;
    }

    const anoData = dadosMat.anos.find((a) => a.ano === anoSelecionado);
    if (!anoData) return;

    setUnidadesDisponiveis(anoData.unidades_tematicas);
    setListaMestraObjetos(
      anoData.unidades_tematicas.flatMap((u) => u.objetos_de_conhecimento)
    );
    setListaMestraHabilidades(
      anoData.unidades_tematicas.flatMap((u) =>
        u.objetos_de_conhecimento.flatMap((o) => o.habilidades)
      )
    );

    // Mantém pelo menos uma linha de habilidade para permitir seleção imediata
    resetSelecoes();
  }, [anoSelecionado]);

  // 2) Atualiza objetos ao mudar a UNIDADE (fluxo direto)
  useEffect(() => {
    if (isReverseSearching.current) return;

    if (!unidadeSelecionada) {
      resetObjetosEHabilidades();
      return;
    }

    const unidade = unidadesDisponiveis.find(
      (u) => u.nome === unidadeSelecionada
    );
    if (unidade) setObjetosDisponiveis(unidade.objetos_de_conhecimento);

    // ao trocar de unidade, limpa objeto e habilidades
    resetObjetosEHabilidades();
  }, [unidadeSelecionada, unidadesDisponiveis]);

  // 3) Atualiza habilidades ao mudar OBJETO (fluxo direto) + seleciona 1ª habilidade automaticamente
  useEffect(() => {
    if (isReverseSearching.current) return;

    if (!objetoSelecionado) {
      setHabilidadesDisponiveis([]);
      setHabilidadesSelecionadas(['']);
      return;
    }

    const baseDeObjetos = unidadeSelecionada
      ? objetosDisponiveis
      : listaMestraObjetos;
    const objeto = baseDeObjetos.find((o) => o.nome === objetoSelecionado);
    if (objeto) {
      setHabilidadesDisponiveis(objeto.habilidades);
      const firstCode = objeto.habilidades[0]?.codigo ?? '';
      // Seleciona automaticamente a primeira habilidade disponível ao escolher o objeto
      setHabilidadesSelecionadas(firstCode ? [firstCode] : ['']);
    } else {
      setHabilidadesSelecionadas(['']);
    }
  }, [
    objetoSelecionado,
    objetosDisponiveis,
    listaMestraObjetos,
    unidadeSelecionada,
  ]);

  // 4) Busca reversa pela HABILIDADE -> preenche unidade e objeto
  useEffect(() => {
    const primeira = habilidadesSelecionadas[0];
    if (!primeira || unidadeSelecionada || objetoSelecionado) return;

    isReverseSearching.current = true;
    const anoData = dadosMat.anos.find((a) => a.ano === anoSelecionado);
    if (!anoData) {
      isReverseSearching.current = false;
      return;
    }

    let unidadeEncontrada: UnidadeTematica | undefined;
    let objetoEncontrado: ObjetoDeConhecimento | undefined;

    outer: for (const unidade of anoData.unidades_tematicas) {
      for (const objeto of unidade.objetos_de_conhecimento) {
        if (objeto.habilidades.some((h) => h.codigo === primeira)) {
          unidadeEncontrada = unidade;
          objetoEncontrado = objeto;
          break outer;
        }
      }
    }

    if (unidadeEncontrada && objetoEncontrado) {
      setUnidadeSelecionada(unidadeEncontrada.nome);
      setObjetosDisponiveis(unidadeEncontrada.objetos_de_conhecimento);
      setObjetoSelecionado(objetoEncontrado.nome);
      setHabilidadesDisponiveis(objetoEncontrado.habilidades);
      // mantém a habilidade já escolhida pelo usuário (não sobrescreve)
    }

    setTimeout(() => (isReverseSearching.current = false), 0);
  }, [
    habilidadesSelecionadas,
    anoSelecionado,
    unidadeSelecionada,
    objetoSelecionado,
  ]);

  // 5) Busca reversa pelo OBJETO -> preenche a unidade e seleciona 1ª habilidade, se necessário
  useEffect(() => {
    if (!objetoSelecionado || unidadeSelecionada) return;

    isReverseSearching.current = true;
    const anoData = dadosMat.anos.find((a) => a.ano === anoSelecionado);
    if (!anoData) {
      isReverseSearching.current = false;
      return;
    }

    const unidade = anoData.unidades_tematicas.find((u) =>
      u.objetos_de_conhecimento.some((o) => o.nome === objetoSelecionado)
    );

    if (unidade) {
      setUnidadeSelecionada(unidade.nome);
      setObjetosDisponiveis(unidade.objetos_de_conhecimento);

      const obj = unidade.objetos_de_conhecimento.find(
        (o) => o.nome === objetoSelecionado
      );
      if (obj) {
        setHabilidadesDisponiveis(obj.habilidades);
        const firstCode = obj.habilidades[0]?.codigo ?? '';
        // Se ainda não há habilidade selecionada, seleciona a primeira automaticamente
        const jaTemAlguma = habilidadesSelecionadas.some((c) => !!c);
        if (!jaTemAlguma)
          setHabilidadesSelecionadas(firstCode ? [firstCode] : ['']);
      }
    }

    setTimeout(() => (isReverseSearching.current = false), 0);
  }, [
    objetoSelecionado,
    anoSelecionado,
    unidadeSelecionada,
    habilidadesSelecionadas,
  ]);

  // Helpers
  const resetTudo = () => {
    setUnidadesDisponiveis([]);
    setListaMestraHabilidades([]);
    setListaMestraObjetos([]);
    setUnidadeSelecionada('');
    setObjetoSelecionado('');
    setHabilidadesSelecionadas([]); // sem ano, não renderiza linha
  };

  const resetSelecoes = () => {
    setUnidadeSelecionada('');
    setObjetoSelecionado('');
    setHabilidadesSelecionadas(['']); // mantém uma linha visível
  };

  const resetObjetosEHabilidades = () => {
    setObjetoSelecionado('');
    setHabilidadesDisponiveis([]);
    setHabilidadesSelecionadas(['']); // mantém uma linha visível
  };

  const handleHabilidadeChange = (index: number, novoCodigo: string) => {
    const novos = [...habilidadesSelecionadas];
    novos[index] = novoCodigo;
    setHabilidadesSelecionadas(novos);
  };

  const handleAdicionarHabilidade = () => {
    setHabilidadesSelecionadas((curr) => {
      const disponiveis = (
        objetoSelecionado ? habilidadesDisponiveis : listaMestraHabilidades
      ).length;
      // Não permitir criar mais linhas do que o número de habilidades disponíveis
      if (curr.length >= disponiveis) return curr;
      return [...curr, ''];
    });
  };

  const handleRemoverHabilidade = (index: number) => {
    setHabilidadesSelecionadas((curr) => curr.filter((_, i) => i !== index));
  };

  // Opções para cada Select pesquisável
  const anosOptions = dadosMat.anos.map((a) => ({
    value: a.ano,
    label: a.ano,
  }));
  const unidadesOptions = unidadesDisponiveis.map((u) => ({
    value: u.nome,
    label: u.nome,
  }));

  // Ao escolher apenas o ANO, mostra TODOS os objetos do ano;
  // Se a unidade foi selecionada, restringe aos objetos daquela unidade
  const objetosParaExibir = unidadeSelecionada
    ? objetosDisponiveis
    : listaMestraObjetos;
  const objetosOptions = objetosParaExibir.map((o) => ({
    value: o.nome,
    label: o.nome,
  }));

  // Para habilidades: se houver objeto escolhido, restringe; caso contrário, mostra todas do ano
  const habilidadesParaExibir = objetoSelecionado
    ? habilidadesDisponiveis
    : listaMestraHabilidades;

  // Regras para o botão "+ Adicionar outra habilidade"
  const selectedNonEmpty = habilidadesSelecionadas.filter((c) => !!c);
  const availableCodes = habilidadesParaExibir.map((h) => h.codigo);
  const remainingCount = availableCodes.filter(
    (c) => !selectedNonEmpty.includes(c)
  ).length;
  const canShowAdd =
    !!anoSelecionado &&
    selectedNonEmpty.length > 0 &&
    availableCodes.length > 1 &&
    remainingCount > 0 &&
    // não permitir mais linhas do que habilidades existentes
    habilidadesSelecionadas.length < availableCodes.length;

  return (
    <div className="container mx-auto p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Plano Mestre 🚀</h1>
        <p className="text-muted-foreground">
          Selecione em qualquer ordem: Ano, Unidade, Objeto ou Habilidade. Cada
          seletor abre com um campo de busca interno.
        </p>

        {/* Ano / Série */}
        <SearchableSelect
          label="Ano"
          placeholder="Selecione o Ano"
          value={anoSelecionado}
          onChange={setAnoSelecionado}
          options={anosOptions}
        />

        {/* Unidade Temática */}
        <SearchableSelect
          label="Unidade Temática"
          placeholder={
            anoSelecionado ? 'Selecione a Unidade' : 'Escolha um ano primeiro'
          }
          value={unidadeSelecionada}
          onChange={setUnidadeSelecionada}
          options={unidadesOptions}
          disabled={!anoSelecionado}
        />

        {/* Objeto de Conhecimento */}
        <SearchableSelect
          label="Objeto de Conhecimento"
          placeholder={
            anoSelecionado ? 'Selecione o Objeto' : 'Escolha um ano primeiro'
          }
          value={objetoSelecionado}
          onChange={setObjetoSelecionado}
          options={objetosOptions}
          disabled={!anoSelecionado}
        />

        {/* Habilidades (multi) */}
        <div className="grid gap-2">
          <Label>Habilidades</Label>
          {habilidadesSelecionadas.map((codigo, index) => {
            // Evita duplicidade entre linhas
            const opcoesFiltradas = habilidadesParaExibir.filter(
              (h) =>
                !habilidadesSelecionadas.some(
                  (sel, i) => i !== index && sel === h.codigo
                )
            );
            const habilidadesOptions = opcoesFiltradas.map((h) => ({
              value: h.codigo,
              label: `${h.codigo} - ${h.descricao}`,
            }));

            return (
              <div key={index} className="flex items-center gap-2">
                <div className="flex-1">
                  <SearchableSelect
                    placeholder={
                      anoSelecionado
                        ? 'Selecione a Habilidade'
                        : 'Escolha um ano primeiro'
                    }
                    value={codigo}
                    onChange={(valor) => handleHabilidadeChange(index, valor)}
                    options={habilidadesOptions}
                    disabled={!anoSelecionado}
                  />
                </div>
                {index > 0 && (
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => handleRemoverHabilidade(index)}
                    title="Remover habilidade"
                  >
                    ×
                  </Button>
                )}
              </div>
            );
          })}

          {/* Botão para adicionar habilidade extra quando houver mais de uma possível
              e enquanto ainda existirem habilidades não adicionadas. */}
          {canShowAdd && (
            <Button
              onClick={handleAdicionarHabilidade}
              variant="outline"
              className="mt-2"
            >
              + Adicionar outra habilidade
            </Button>
          )}
        </div>

        {/* Resumo */}
        {habilidadesSelecionadas.filter((c) => c).length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Habilidades Selecionadas</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc pl-5 space-y-2">
                {habilidadesSelecionadas
                  .filter((c) => c)
                  .map((code) => {
                    const habilidade = listaMestraHabilidades.find(
                      (h) => h.codigo === code
                    );
                    return (
                      <li key={code}>
                        <strong>{code}:</strong> {habilidade?.descricao}
                      </li>
                    );
                  })}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default App;
