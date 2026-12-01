import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from 'chart.js';
import { catchError, finalize } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { ClienteService } from '../../services/cliente.service';
import { VeiculoService } from '../../services/veiculo.service';
import { OrdemServicoService } from '../../services/ordem-servico.service';
import { OrdemServico } from '../../models/ordem-servico';

type PeriodoDashboard = 'semana' | 'mes' | 'ano' | 'personalizado';
type Intervalo = { inicio: Date; fim: Date };
type Balde = { inicio: Date; fim: Date; rotulo: string };

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('ordensAbertasCanvas') private ordensAbertasCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('ordensConcluidasCanvas') private ordensConcluidasCanvas?: ElementRef<HTMLCanvasElement>;

  totalClientes: number | null = null;
  totalVeiculos: number | null = null;
  ordensAbertas: number | null = null;
  ordensConcluidas: number | null = null;
  ordensEmAndamento: number | null = null;
  ordensCanceladas: number | null = null;
  ordensCriadasNoPeriodo: number | null = null;
  ordensConcluidasNoPeriodo: number | null = null;
  variacaoOrdensCriadas: number | null = null;
  variacaoOrdensConcluidas: number | null = null;
  carregando = true;
  erroCarregamento = false;
  periodo: PeriodoDashboard = 'mes';
  dataInicioPersonalizada = '';
  dataFimPersonalizada = '';
  possuiOrdens = false;

  private ordens: OrdemServico[] | null = null;
  private viewPronta = false;
  private chartOrdensAbertas?: Chart;
  private chartOrdensConcluidas?: Chart;

  constructor(
    private clienteService: ClienteService,
    private veiculoService: VeiculoService,
    private ordemServicoService: OrdemServicoService
  ) {}

  ngOnInit(): void {
    this.carregarDados();
  }

  ngAfterViewInit(): void {
    this.viewPronta = true;
    this.atualizarDashboard();
  }

  ngOnDestroy(): void {
    this.limparGraficos();
  }

  carregarDados(): void {
    this.carregando = true;
    this.erroCarregamento = false;

    forkJoin({
      clientes: this.clienteService.listar().pipe(catchError(() => of(null))),
      veiculos: this.veiculoService.listar().pipe(catchError(() => of(null))),
      ordens: this.ordemServicoService.listar().pipe(catchError(() => of(null)))
    })
      .pipe(finalize(() => (this.carregando = false)))
      .subscribe(({ clientes, veiculos, ordens }) => {
        this.ordens = ordens;
        this.erroCarregamento = clientes === null || veiculos === null || ordens === null;
        this.totalClientes = clientes?.length ?? null;
        this.totalVeiculos = veiculos?.length ?? null;
        this.ordensAbertas = ordens?.filter((ordem) => ordem.status === 'ABERTA').length ?? null;
        this.ordensEmAndamento = ordens?.filter((ordem) => ordem.status === 'EM_ANDAMENTO').length ?? null;
        this.ordensConcluidas = ordens?.filter((ordem) => ordem.status === 'CONCLUIDA').length ?? null;
        this.ordensCanceladas = ordens?.filter((ordem) => ordem.status === 'CANCELADA').length ?? null;
        this.atualizarDashboard();
      });
  }

  selecionarPeriodo(periodo: PeriodoDashboard): void {
    this.periodo = periodo;
    this.atualizarDashboard();
  }

  atualizarPeriodoPersonalizado(): void {
    if (this.dataInicioPersonalizada && this.dataFimPersonalizada) {
      this.atualizarDashboard();
    }
  }

  get periodoInvalido(): boolean {
    return this.periodo === 'personalizado' && !!this.dataInicioPersonalizada && !!this.dataFimPersonalizada &&
      this.dataInicioPersonalizada > this.dataFimPersonalizada;
  }

  get descricaoPeriodo(): string {
    const intervalo = this.intervaloAtual();
    if (!intervalo) return 'Selecione um intervalo válido';
    const formatar = (data: Date) => new Intl.DateTimeFormat('pt-BR').format(data);
    return `${formatar(intervalo.inicio)} a ${formatar(intervalo.fim)}`;
  }

  getClasseVariacao(valor: number | null): string {
    if (valor === null || valor === 0) return 'variation-neutral';
    return valor > 0 ? 'variation-positive' : 'variation-negative';
  }

  formatarVariacao(valor: number | null): string {
    if (valor === null) return 'Sem base para comparar';
    if (valor === 0) return 'Sem variação';
    return `${valor > 0 ? '+' : ''}${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(valor)}%`;
  }

  private atualizarDashboard(): void {
    if (!this.ordens) {
      this.possuiOrdens = false;
      this.ordensCriadasNoPeriodo = null;
      this.ordensConcluidasNoPeriodo = null;
      this.variacaoOrdensCriadas = null;
      this.variacaoOrdensConcluidas = null;
      this.limparGraficos();
      return;
    }

    const atual = this.intervaloAtual();
    if (!atual) {
      this.ordensCriadasNoPeriodo = null;
      this.ordensConcluidasNoPeriodo = null;
      this.variacaoOrdensCriadas = null;
      this.variacaoOrdensConcluidas = null;
      this.possuiOrdens = false;
      this.limparGraficos();
      return;
    }
    const anterior = this.intervaloAnterior(atual);
    const criadasAtual = this.contarPorData('dataAbertura', atual);
    const concluidasAtual = this.contarPorData('dataFechamento', atual, true);
    const criadasAnterior = this.contarPorData('dataAbertura', anterior);
    const concluidasAnterior = this.contarPorData('dataFechamento', anterior, true);

    this.ordensCriadasNoPeriodo = this.ordens.every((ordem) => this.temData(ordem.dataAbertura)) ? criadasAtual : null;
    this.ordensConcluidasNoPeriodo = this.ordens.every((ordem) => ordem.status !== 'CONCLUIDA' || this.temData(ordem.dataFechamento))
      ? concluidasAtual
      : null;
    this.variacaoOrdensCriadas = this.ordensCriadasNoPeriodo === null ? null : this.calcularVariacao(criadasAtual, criadasAnterior);
    this.variacaoOrdensConcluidas = this.ordensConcluidasNoPeriodo === null ? null : this.calcularVariacao(concluidasAtual, concluidasAnterior);
    this.possuiOrdens = this.ordens.some((ordem) =>
      this.estaNoIntervalo(ordem.dataAbertura, atual) ||
      (ordem.status === 'CONCLUIDA' && this.estaNoIntervalo(ordem.dataFechamento, atual))
    );

    if (this.viewPronta) this.renderizarGraficos(atual);
  }

  private renderizarGraficos(intervalo: Intervalo): void {
    const canvasAbertas = this.ordensAbertasCanvas?.nativeElement;
    const canvasConcluidas = this.ordensConcluidasCanvas?.nativeElement;
    if (!canvasAbertas || !canvasConcluidas || !this.ordens) return;

    this.chartOrdensAbertas?.destroy();
    this.chartOrdensConcluidas?.destroy();
    const baldes = this.criarBaldes(intervalo);
    const dadosAbertas = baldes.map((balde) => this.ordens!.filter((ordem) => this.estaNoIntervalo(ordem.dataAbertura, balde)).length);
    const dadosConcluidas = baldes.map((balde) => this.ordens!.filter((ordem) =>
      ordem.status === 'CONCLUIDA' && this.estaNoIntervalo(ordem.dataFechamento, balde)
    ).length);
    const rotulos = baldes.map((balde) => balde.rotulo);
    const opcoes: ChartConfiguration['options'] = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#201e1d',
          titleColor: '#f3f2f2',
          bodyColor: '#f3f2f2',
          borderColor: 'rgba(243, 242, 242, 0.2)',
          borderWidth: 1,
          padding: 10
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(243, 242, 242, 0.07)' },
          ticks: { color: 'rgba(243, 242, 242, 0.62)', maxRotation: 0, autoSkip: true }
        },
        y: {
          beginAtZero: true,
          ticks: { color: 'rgba(243, 242, 242, 0.62)', precision: 0 },
          grid: { color: 'rgba(243, 242, 242, 0.1)' }
        }
      }
    };

    this.chartOrdensAbertas = new Chart(canvasAbertas, {
      type: 'line',
      data: { labels: rotulos, datasets: [{
        label: 'Ordens criadas', data: dadosAbertas,
        borderColor: '#ff6b52', backgroundColor: 'rgba(236, 48, 19, 0.16)',
        pointBackgroundColor: '#ff6b52', pointBorderColor: '#151312', pointRadius: 3,
        pointHoverRadius: 5, borderWidth: 2, fill: true, tension: 0.32
      }] },
      options: opcoes
    });

    this.chartOrdensConcluidas = new Chart(canvasConcluidas, {
      type: 'bar',
      data: { labels: rotulos, datasets: [{
        label: 'Ordens concluídas', data: dadosConcluidas,
        backgroundColor: 'rgba(255, 107, 82, 0.72)', hoverBackgroundColor: '#ff6b52',
        borderColor: '#ff6b52', borderWidth: 1, borderRadius: 2, maxBarThickness: 34
      }] },
      options: opcoes
    });
  }

  private limparGraficos(): void {
    this.chartOrdensAbertas?.destroy();
    this.chartOrdensConcluidas?.destroy();
    this.chartOrdensAbertas = undefined;
    this.chartOrdensConcluidas = undefined;
  }

  private intervaloAtual(): Intervalo | null {
    const hoje = this.inicioDoDia(new Date());
    if (this.periodo === 'personalizado') {
      if (!this.dataInicioPersonalizada || !this.dataFimPersonalizada || this.periodoInvalido) return null;
      return {
        inicio: this.inicioDoDia(new Date(`${this.dataInicioPersonalizada}T00:00:00`)),
        fim: this.inicioDoDia(new Date(`${this.dataFimPersonalizada}T00:00:00`))
      };
    }
    if (this.periodo === 'semana') {
      const inicio = new Date(hoje);
      inicio.setDate(inicio.getDate() - ((inicio.getDay() + 6) % 7));
      return { inicio, fim: hoje };
    }
    if (this.periodo === 'ano') return { inicio: new Date(hoje.getFullYear(), 0, 1), fim: hoje };
    return { inicio: new Date(hoje.getFullYear(), hoje.getMonth(), 1), fim: hoje };
  }

  private intervaloAnterior(atual: Intervalo): Intervalo {
    if (this.periodo === 'ano') {
      return { inicio: new Date(atual.inicio.getFullYear() - 1, 0, 1), fim: new Date(atual.fim.getFullYear() - 1, atual.fim.getMonth(), atual.fim.getDate()) };
    }
    const quantidadeDias = Math.round((atual.fim.getTime() - atual.inicio.getTime()) / 86400000) + 1;
    const fim = new Date(atual.inicio);
    fim.setDate(fim.getDate() - 1);
    const inicio = new Date(fim);
    inicio.setDate(inicio.getDate() - quantidadeDias + 1);
    return { inicio, fim };
  }

  private criarBaldes(intervalo: Intervalo): Balde[] {
    const resultado: Balde[] = [];
    const meses = this.periodo === 'ano';
    const dias = Math.round((intervalo.fim.getTime() - intervalo.inicio.getTime()) / 86400000) + 1;
    const passo = this.periodo === 'semana' || (this.periodo === 'personalizado' && dias <= 31) ? 1 : 7;

    if (meses) {
      const cursor = new Date(intervalo.inicio.getFullYear(), intervalo.inicio.getMonth(), 1);
      while (cursor <= intervalo.fim) {
        const fimMes = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
        const inicio = cursor < intervalo.inicio ? intervalo.inicio : new Date(cursor);
        const fim = fimMes > intervalo.fim ? intervalo.fim : fimMes;
        resultado.push({ inicio, fim, rotulo: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(cursor).replace('.', '') });
        cursor.setMonth(cursor.getMonth() + 1);
      }
      return resultado;
    }

    let cursor = new Date(intervalo.inicio);
    while (cursor <= intervalo.fim) {
      const fim = new Date(cursor);
      fim.setDate(fim.getDate() + passo - 1);
      if (fim > intervalo.fim) fim.setTime(intervalo.fim.getTime());
      const rotulo = passo === 1
        ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(cursor)
        : `${new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(cursor)}–${new Intl.DateTimeFormat('pt-BR', { day: '2-digit' }).format(fim)}`;
      resultado.push({ inicio: new Date(cursor), fim, rotulo });
      cursor.setDate(cursor.getDate() + passo);
    }
    return resultado;
  }

  private contarPorData(campo: 'dataAbertura' | 'dataFechamento', intervalo: Intervalo, apenasConcluidas = false): number {
    return (this.ordens ?? []).filter((ordem) =>
      (!apenasConcluidas || ordem.status === 'CONCLUIDA') && this.estaNoIntervalo(ordem[campo], intervalo)
    ).length;
  }

  private estaNoIntervalo(data: string | undefined, intervalo: Intervalo): boolean {
    if (!this.temData(data)) return false;
    const dia = data!.slice(0, 10);
    return dia >= this.chaveData(intervalo.inicio) && dia <= this.chaveData(intervalo.fim);
  }

  private temData(data: string | undefined): boolean {
    return typeof data === 'string' && /^\d{4}-\d{2}-\d{2}/.test(data) && !Number.isNaN(Date.parse(data));
  }

  private calcularVariacao(atual: number, anterior: number): number | null {
    if (anterior === 0) return atual === 0 ? 0 : null;
    return Number((((atual - anterior) / anterior) * 100).toFixed(1));
  }

  private inicioDoDia(data: Date): Date {
    return new Date(data.getFullYear(), data.getMonth(), data.getDate());
  }

  private chaveData(data: Date): string {
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  }
}
