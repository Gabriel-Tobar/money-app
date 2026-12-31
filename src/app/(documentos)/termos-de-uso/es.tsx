import Link from 'next/link';
import { Perguntas, type Documento } from '@/componentes/artigo';

export const es: Documento = {
  chamada: 'Las reglas para usar Money, escritas para leerse. Cada parte empieza con un resumen de lo que importa.',
  minutos: 6,
  abertura: 'Organizar el dinero ya da bastante trabajo. Por eso estos términos dicen de forma directa qué hace Money, qué no hace y qué se espera de quien lo usa. Al crear una cuenta, aceptas lo que está escrito aquí.',
  secoes: [
    {
      id: 'o-que-e', titulo: 'Qué es Money',
      resumo: 'una herramienta para registrar y entender tu propio dinero.',
      texto: <>
        <p>Money es un sistema de organización financiera personal. En él registras ingresos y gastos, sigues tus cuentas y tarjetas, defines límites por categoría, planificas metas y ves todo eso en gráficos e informes.</p>
        <p>Funciona en un sitio, alojado en Vercel, o instalado en una computadora. En estos términos, “quien administra la instalación” es la persona responsable de ese sitio o computadora. Muchas veces, es alguien de tu familia o tú.</p>
      </>,
    },
    {
      id: 'sua-conta', titulo: 'Tu cuenta',
      resumo: 'usa datos verdaderos, guarda bien la contraseña y no prestes el acceso.',
      texto: <>
        <p>Para usar el sistema creas una cuenta con nombre, correo y contraseña. El correo sirve para identificarte al entrar. La contraseña debe tener al menos 8 caracteres.</p>
        <ul>
          <li>Eres responsable de lo que se haga con tu acceso.</li>
          <li>Si sospechas que alguien descubrió tu contraseña, cámbiala en Ajustes. Eso cierra la sesión en todos los demás navegadores, desactiva las notificaciones de los otros dispositivos y desconecta Muse.</li>
          <li>Cada cuenta ve solo sus propios registros. Quien comparte el mismo Money contigo no ve tus datos en el sistema.</li>
        </ul>
        <p>Money no envía correos, así que no existe recuperación automática de contraseña. Guarda la tuya en un lugar seguro.</p>
      </>,
    },
    {
      id: 'seus-dados', titulo: 'Lo que registras es tuyo',
      resumo: 'los datos te pertenecen y puedes llevártelos cuando quieras.',
      texto: <>
        <p>Movimientos, cuentas, metas y todo lo demás que agregues sigue siendo tuyo. Usar Money no transfiere ningún derecho sobre esa información.</p>
        <blockquote>Tus registros son tuyos: para consultarlos, exportarlos o eliminarlos.</blockquote>
        <p>En Ajustes descargas una planilla con los movimientos o un archivo con todos los datos. Los detalles de cómo se trata la información están en los <Link href="/termos-de-privacidade">Términos de privacidad</Link>.</p>
      </>,
    },
    {
      id: 'o-que-nao-e', titulo: 'Qué no es Money',
      resumo: 'no es un banco, no mueve dinero y no da consejos de inversión.',
      texto: <>
        <p>Money no es una institución financiera ni de pago. No guarda dinero, no hace transferencias, no paga facturas y no se conecta a tu cuenta del banco.</p>
        <p>Cuando marcas algo como pagado o registras el pago de una factura, eso es una anotación. El pago de verdad debe hacerse en tu banco.</p>
        <p>Los gráficos, las previsiones y los avisos sirven para informar. No son asesoría financiera, contable, tributaria ni de inversiones. Para decisiones importantes, consulta a un profesional habilitado.</p>
        <p>Los “números rojos” son el límite que tú mismo eliges para el mes, no la situación de tu cuenta en el banco. Las notificaciones dependen de tu dispositivo y del servicio del navegador y pueden tardar o no llegar, así que no cuentes solo con ellas para pagar a tiempo.</p>
        <p>Muse es un asistente de Meta, con términos propios. Puede entender mal lo que pediste: revisa en Money lo que anotó.</p>
      </>,
    },
    {
      id: 'calculos', titulo: 'Cálculos y previsiones',
      resumo: 'los números dependen de lo que se registró. Revísalos antes de decidir.',
      texto: <>
        <p>Todo valor que se muestra sale de los registros que hiciste o importaste. Si falta un gasto, el saldo de Money será distinto al del banco.</p>
        <ul>
          <li><strong>Saldo:</strong> valor inicial de la cuenta, más lo que entró, menos lo que salió.</li>
          <li><strong>Previsto:</strong> saldo de hoy, más lo que falta cobrar, menos lo que falta pagar en el período, facturas incluidas.</li>
          <li><strong>Facturas:</strong> se calculan con los días de cierre y vencimiento que indicaste. El emisor de la tarjeta puede adelantar o atrasar el cierre, por ejemplo en feriados.</li>
          <li><strong>Extractos importados:</strong> la categoría sugerida es una suposición. Revisa la lista antes de confirmar.</li>
        </ul>
      </>,
    },
    {
      id: 'uso-responsavel', titulo: 'Uso responsable',
      resumo: 'úsalo para fines lícitos y respeta los datos de los demás.',
      texto: <>
        <p>Al usar Money, aceptas no:</p>
        <ul>
          <li>intentar acceder a la cuenta o a los registros de otra persona;</li>
          <li>burlar el acceso, los límites de intentos o cualquier otra protección;</li>
          <li>usar el sistema para ocultar, planear o registrar actividades ilegales;</li>
          <li>registrar datos de terceros sin un motivo legítimo.</li>
        </ul>
      </>,
    },
    {
      id: 'copias', titulo: 'Copias de seguridad y disponibilidad',
      resumo: 'el sitio hace copias automáticas, pero tener la tuya siempre es más seguro.',
      texto: <>
        <p>El sitio depende de Vercel y de los límites de su plan gratuito. Si se superan, Money puede quedar fuera de línea por un tiempo. En la computadora, está disponible mientras la máquina esté encendida y el sistema en ejecución.</p>
        <p>En el sitio, una copia por día de la semana se hace sola. En la computadora, la copia te toca a ti: cierra Money y guarda la carpeta <strong>data</strong> en otro lugar. En ambos casos, conviene descargar todos tus datos en Ajustes de vez en cuando.</p>
        <p>El sistema se ofrece tal como está. Dentro de lo que permite la ley, quien administra la instalación no responde por pérdidas causadas por fallas del equipo o del alojamiento, falta de copia de seguridad o información registrada de forma incorrecta. Nada de esto quita derechos que la ley te garantiza.</p>
      </>,
    },
    {
      id: 'encerramento', titulo: 'Cerrar la cuenta',
      resumo: 'la eliminas cuando quieras, y es definitivo.',
      texto: <p>En Ajustes existe la opción de eliminar la cuenta. Pide tu contraseña y borra el perfil y todos los registros de la base de datos. No se puede deshacer, así que exporta antes lo que quieras conservar.</p>,
    },
    {
      id: 'mudancas', titulo: 'Cambios en estos términos',
      resumo: 'el texto puede actualizarse, y la fecha de arriba muestra cuándo.',
      texto: <>
        <p>Estos términos pueden cambiar cuando cambie el sistema. La fecha de vigencia aparece al inicio de la página. Si un cambio afecta tus derechos, quien administra la instalación debe avisar antes de que entre en vigor.</p>
        <p>Se aplican las leyes brasileñas, entre ellas el Código de Defensa del Consumidor, cuando corresponda, el Marco Civil de Internet y la Ley General de Protección de Datos.</p>
      </>,
    },
    {
      id: 'perguntas', titulo: 'Preguntas frecuentes',
      texto: <Perguntas itens={[
        ['¿Money cobra algo?', 'No hay cobros dentro del sistema. Tampoco pide datos de tarjeta para pagar.'],
        ['¿Puedo usarlo con mi familia?', 'Sí. Cada persona crea su propia cuenta y ve solo sus registros.'],
        ['Si marco una factura como pagada, ¿se paga?', 'No. La marca solo actualiza tu organización. El pago se hace en tu banco.'],
        ['El saldo no coincide con el banco. ¿Qué hago?', 'Abre Cuentas, edita la cuenta y escribe el saldo correcto de hoy. Money ajusta la diferencia sin crear un gasto falso.'],
        ['Olvidé la contraseña. ¿Y ahora?', 'No existe recuperación por correo. Quien administra la instalación tiene acceso al archivo de la base de datos y puede ayudar.'],
      ]} />,
    },
    {
      id: 'glossario', titulo: 'Glosario',
      texto: <dl>
        <div><dt>Movimiento</dt><dd>Cada registro de dinero que entra, sale o cambia de cuenta.</dd></div>
        <div><dt>Fijo</dt><dd>Un movimiento que se repite, como el alquiler, el sueldo o una suscripción.</dd></div>
        <div><dt>Cierre</dt><dd>Día en que la factura de la tarjeta deja de recibir compras. Lo que viene después entra en la siguiente.</dd></div>
        <div><dt>Presupuesto</dt><dd>El límite de gasto que defines para una categoría en el mes.</dd></div>
        <div><dt>Instalación</dt><dd>La copia de Money que se ejecuta en un sitio o una computadora, junto con su base de datos.</dd></div>
      </dl>,
    },
  ],
};
