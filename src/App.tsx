import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useEffect, useState, useRef } from 'react';
import './App.css';
import { Button } from '@/components/ui/button';
import type {
  BnccMatematica,
  UnidadeTematica,
  ObjetoDeConhecimento,
  Habilidade,
} from '@/types/bncc';
import bnccMatData from '@/data/bncc_mat.json';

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

  const isReverseSearching = useRef(false);

  // Atualiza quando ANO muda
  useEffect(() => {
    if (!anoSelecionado) {
      setUnidadesDisponiveis([]);
      setListaMestraHabilidades([]);
      resetSelecoes();
      return;
    }

    const anoEncontrado = dadosMat.anos.find(
      (ano) => ano.ano === anoSelecionado
    );
    if (anoEncontrado) {
      setUnidadesDisponiveis(anoEncontrado.unidades_tematicas);
      const todasAsHabilidades = anoEncontrado.unidades_tematicas.flatMap((u) =>
        u.objetos_de_conhecimento.flatMap((o) => o.habilidades)
      );
      setListaMestraHabilidades(todasAsHabilidades);
    }
    resetSelecoes();
  }, [anoSelecionado]);

  // Atualiza quando UNIDADE muda (se não for busca reversa)
  useEffect(() => {
    if (isReverseSearching.current) return;

    if (!unidadeSelecionada) {
      setObjetosDisponiveis([]);
      resetObjetosEHabilidades();
      return;
    }

    const unidade = unidadesDisponiveis.find(
      (u) => u.nome === unidadeSelecionada
    );
    if (unidade) {
      setObjetosDisponiveis(unidade.objetos_de_conhecimento);
    }
    resetObjetosEHabilidades();
  }, [unidadeSelecionada, unidadesDisponiveis]);

  // Atualiza quando OBJETO muda (se não for busca reversa)
  useEffect(() => {
    if (isReverseSearching.current) return;

    if (!objetoSelecionado) {
      setHabilidadesDisponiveis([]);
      setHabilidadesSelecionadas(['']);
      return;
    }

    const objeto = objetosDisponiveis.find((o) => o.nome === objetoSelecionado);
    if (objeto) {
      setHabilidadesDisponiveis(objeto.habilidades);
    }
    setHabilidadesSelecionadas(['']);
  }, [objetoSelecionado, objetosDisponiveis]);

  // Busca reversa (Ano + Habilidade → Unidade + Objeto)
  useEffect(() => {
    const primeiraHabilidade = habilidadesSelecionadas[0];

    if (!primeiraHabilidade || unidadeSelecionada || objetoSelecionado) return;

    isReverseSearching.current = true;

    const anoData = dadosMat.anos.find((a) => a.ano === anoSelecionado);
    if (!anoData) {
      isReverseSearching.current = false;
      return;
    }

    let unidadeEncontrada: UnidadeTematica | undefined;
    let objetoEncontrado: ObjetoDeConhecimento | undefined;

    for (const unidade of anoData.unidades_tematicas) {
      for (const objeto of unidade.objetos_de_conhecimento) {
        if (objeto.habilidades.some((h) => h.codigo === primeiraHabilidade)) {
          unidadeEncontrada = unidade;
          objetoEncontrado = objeto;
          break;
        }
      }
      if (unidadeEncontrada) break;
    }

    if (unidadeEncontrada && objetoEncontrado) {
      setUnidadeSelecionada(unidadeEncontrada.nome);
      setObjetosDisponiveis(unidadeEncontrada.objetos_de_conhecimento);

      setObjetoSelecionado(objetoEncontrado.nome);
      setHabilidadesDisponiveis(objetoEncontrado.habilidades);
    }

    setTimeout(() => {
      isReverseSearching.current = false;
    }, 0);
  }, [habilidadesSelecionadas, anoSelecionado]);

  // Helpers
  const resetSelecoes = () => {
    setUnidadeSelecionada('');
    setObjetoSelecionado('');
    setHabilidadesSelecionadas(['']);
  };

  const resetObjetosEHabilidades = () => {
    setObjetoSelecionado('');
    setHabilidadesDisponiveis([]);
    setHabilidadesSelecionadas(['']);
  };

  const handleHabilidadeChange = (index: number, novoCodigo: string) => {
    const novosCodigos = [...habilidadesSelecionadas];
    novosCodigos[index] = novoCodigo;
    setHabilidadesSelecionadas(novosCodigos);
  };

  const handleAdicionarHabilidade = () => {
    setHabilidadesSelecionadas([...habilidadesSelecionadas, '']);
  };

  const handleRemoverHabilidade = (index: number) => {
    const novosCodigos = habilidadesSelecionadas.filter((_, i) => i !== index);
    setHabilidadesSelecionadas(novosCodigos);
  };

  return (
    <div className="container mx-auto p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Plano Mestre 🚀</h1>
        <p className="text-muted-foreground">
          Selecione os campos em ordem ou escolha uma habilidade para preencher
          tudo automaticamente.
        </p>

        {/* Ano */}
        <div className="grid w-full items-center gap-1.5">
          <Label htmlFor="ano">Ano</Label>
          <Select value={anoSelecionado} onValueChange={setAnoSelecionado}>
            <SelectTrigger id="ano">
              <SelectValue placeholder="Selecione o Ano" />
            </SelectTrigger>
            <SelectContent>
              {dadosMat.anos.map((ano) => (
                <SelectItem key={ano.ano} value={ano.ano}>
                  {ano.ano}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Unidade Temática */}
        <div className="grid w-full items-center gap-1.5">
          <Label htmlFor="unidade">Unidade Temática</Label>
          <Select
            value={unidadeSelecionada}
            onValueChange={setUnidadeSelecionada}
            disabled={!anoSelecionado}
          >
            <SelectTrigger id="unidade">
              <SelectValue placeholder="Selecione a Unidade" />
            </SelectTrigger>
            <SelectContent>
              {unidadesDisponiveis.map((unidade) => (
                <SelectItem key={unidade.nome} value={unidade.nome}>
                  {unidade.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Objeto de Conhecimento */}
        <div className="grid w-full items-center gap-1.5">
          <Label htmlFor="objeto">Objeto de Conhecimento</Label>
          <Select
            value={objetoSelecionado}
            onValueChange={setObjetoSelecionado}
            disabled={!unidadeSelecionada}
          >
            <SelectTrigger id="objeto">
              <SelectValue placeholder="Selecione o Objeto de Conhecimento" />
            </SelectTrigger>
            <SelectContent>
              {objetosDisponiveis.map((objeto) => (
                <SelectItem key={objeto.nome} value={objeto.nome}>
                  {objeto.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Habilidades */}
        <div className="grid w-full items-center gap-2">
          <Label>Habilidades</Label>
          {habilidadesSelecionadas.map((codigo, index) => {
            const opcoesDisponiveis = objetoSelecionado
              ? habilidadesDisponiveis
              : listaMestraHabilidades;

            const opcoesFiltradas = opcoesDisponiveis.filter(
              (h) =>
                !habilidadesSelecionadas.some(
                  (selectedCode, i) => i !== index && selectedCode === h.codigo
                )
            );

            return (
              <div key={index} className="flex items-center gap-2">
                <Select
                  value={codigo}
                  onValueChange={(valor) =>
                    handleHabilidadeChange(index, valor)
                  }
                  disabled={!anoSelecionado}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a Habilidade" />
                  </SelectTrigger>
                  <SelectContent>
                    {opcoesFiltradas.map((h) => (
                      <SelectItem key={h.codigo} value={h.codigo}>
                        {h.codigo} - {h.descricao.substring(0, 80)}...
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {index > 0 && (
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => handleRemoverHabilidade(index)}
                  >
                    X
                  </Button>
                )}
              </div>
            );
          })}
          <Button
            onClick={handleAdicionarHabilidade}
            variant="outline"
            className="mt-2"
            disabled={
              !objetoSelecionado ||
              habilidadesSelecionadas.some((h) => h === '')
            }
          >
            + Adicionar outra habilidade
          </Button>
        </div>

        {/* Card com resumo */}
        {habilidadesSelecionadas.filter((c) => c).length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Habilidades Selecionadas</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc pl-5 space-y-2">
                {habilidadesSelecionadas
                  .filter((code) => code)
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
