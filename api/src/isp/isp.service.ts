import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClienteIsp, Cobertura, Factura, Plan, Ticket } from './entidades.js';
import type { CoberturaQuery, CrearTicket, ReportarPago } from './esquemas.js';

// Normaliza para comparar municipios y barrios sin importar tildes ni mayúsculas:
// el cliente escribe "zipaquira" y la base dice "Zipaquirá".
const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

@Injectable()
export class IspService {
  constructor(
    @InjectRepository(Plan) private planes: Repository<Plan>,
    @InjectRepository(Cobertura) private cobertura: Repository<Cobertura>,
    @InjectRepository(ClienteIsp) private clientes: Repository<ClienteIsp>,
    @InjectRepository(Factura) private facturas: Repository<Factura>,
    @InjectRepository(Ticket) private tickets: Repository<Ticket>,
  ) {}

  listarPlanes() {
    return this.planes.find({ order: { precioMensual: 'ASC' } });
  }

  async consultarCobertura({ municipio, barrio }: CoberturaQuery) {
    const todos = await this.cobertura.find();
    const enMunicipio = todos.filter((c) => normalizar(c.municipio) === normalizar(municipio));
    if (enMunicipio.length === 0) return { hayCobertura: false, municipio, barrios: [] };
    const coincide = barrio ? enMunicipio.filter((c) => normalizar(c.barrio) === normalizar(barrio)) : [];
    return {
      // Con barrio se responde por ese barrio; sin barrio basta con el municipio.
      hayCobertura: barrio ? coincide.length > 0 : true,
      municipio: enMunicipio[0].municipio,
      tecnologia: (coincide[0] ?? enMunicipio[0]).tecnologia,
      barrios: enMunicipio.map((c) => c.barrio),
    };
  }

  async buscarCliente(documento: string) {
    const cliente = await this.clientes.findOne({ where: { documento } });
    if (!cliente) throw new NotFoundException('No hay un cliente con ese documento');
    return cliente;
  }

  async estadoDeCuenta(documento: string) {
    const cliente = await this.buscarCliente(documento);
    const facturas = await this.facturas.find({
      where: { cliente: { id: cliente.id } },
      order: { periodo: 'DESC' },
    });
    const pendientes = facturas.filter((f) => f.estado === 'pendiente' || f.estado === 'vencida');
    return {
      cliente: { nombre: cliente.nombre, estado: cliente.estado, plan: cliente.plan.nombre },
      saldoPendiente: pendientes.reduce((t, f) => t + f.valor, 0),
      facturas,
    };
  }

  /**
   * El cliente reporta un pago con su comprobante. No se marca como pagada: queda
   * en verificación hasta que alguien la concilie, igual que en la vida real.
   */
  async reportarPago({ facturaId, referencia, valor }: ReportarPago) {
    const factura = await this.facturas.findOne({ where: { id: facturaId } });
    if (!factura) throw new NotFoundException('La factura no existe');
    if (factura.estado === 'pagada') throw new BadRequestException('Esa factura ya está pagada');
    if (valor < factura.valor) {
      throw new BadRequestException(`El valor reportado es menor al de la factura (${factura.valor})`);
    }
    factura.estado = 'en_verificacion';
    factura.referenciaPago = referencia;
    return this.facturas.save(factura);
  }

  async crearTicket({ documento, tipo, descripcion }: CrearTicket) {
    const cliente = await this.buscarCliente(documento);
    return this.tickets.save(this.tickets.create({ cliente, tipo, descripcion }));
  }

  listarTickets() {
    return this.tickets.find({ order: { creadoEn: 'DESC' }, take: 100 });
  }
}
