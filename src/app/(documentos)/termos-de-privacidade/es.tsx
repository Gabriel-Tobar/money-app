import { Perguntas, type Documento } from '@/componentes/artigo';

export const es: Documento = {
  chamada: 'Qué sabe Money sobre ti, dónde se guarda y cómo sigues teniendo el control.',
  minutos: 5,
  abertura: 'Pocas cosas dicen tanto de alguien como su propio extracto. Money se hizo tomando eso en serio: los datos quedan en un único archivo, que solo sirve para que el sistema funcione para ti. Este texto explica dónde está ese archivo y quién puede llegar a él.',
  secoes: [
    {
      id: 'o-que-guardamos', titulo: 'Qué guarda Money',
      resumo: 'tu registro y lo que tú mismo anotas. Nada se recoge a escondidas.',
      texto: <>
        <p>En el sistema solo existe la información que escribes o importas, más lo mínimo necesario para mantener la sesión funcionando.</p>
        <div className="tabela"><table>
          <thead><tr><th>Información</th><th>Para qué sirve</th></tr></thead>
          <tbody>
            <tr><td>Nombre y correo</td><td>Identificarte al entrar y en el panel.</td></tr>
            <tr><td>Contraseña</td><td>Proteger el acceso. Solo se guarda una versión cifrada, que no permite leer la original.</td></tr>
            <tr><td>Movimientos, cuentas, tarjetas, presupuestos, límite del mes y metas</td><td>Calcular saldos, facturas, gráficos, informes y cuánto queda para gastar.</td></tr>
            <tr><td>Fecha en que aceptaste los términos</td><td>Registrar tu consentimiento.</td></tr>
            <tr><td>Sesiones abiertas</td><td>Mantenerte conectado hasta 30 días en cada navegador.</td></tr>
            <tr><td>Dispositivos con notificaciones activadas</td><td>Saber adónde enviar los avisos, solo si tú las activas.</td></tr>
            <tr><td>Asistentes conectados, como Muse</td><td>Reconocer al asistente que autorizaste y lo que puede hacer.</td></tr>
          </tbody>
        </table></div>
      </>,
    },
    {
      id: 'o-que-nao-pedimos', titulo: 'Lo que nunca se pide',
      resumo: 'la contraseña del banco, el número de la tarjeta y los documentos quedan fuera.',
      texto: <>
        <p>Money no necesita ni tiene campos para:</p>
        <ul>
          <li>contraseña, sucursal o número de tu cuenta del banco;</li>
          <li>número, vencimiento o código de seguridad de la tarjeta;</li>
          <li>número o foto de tu documento de identidad.</li>
        </ul>
        <p>Para agregar una tarjeta bastan un apodo, el límite y los días de cierre y vencimiento. Evita poner datos sensibles en los campos de descripción y nota.</p>
      </>,
    },
    {
      id: 'onde-ficam', titulo: 'Dónde están los datos',
      resumo: 'en el sitio, en un archivo privado en Vercel. En la computadora, en la carpeta de Money.',
      texto: <>
        <p>Money se puede usar de dos formas, y el lugar de los datos cambia según la tuya:</p>
        <ul>
          <li><strong>Por el sitio:</strong> todo queda en un archivo privado en Vercel, la empresa que aloja el sistema, con servidor en São Paulo. El archivo no tiene dirección pública. Una copia por día de la semana se guarda en el mismo lugar, por si algo sale mal.</li>
          <li><strong>Instalado en una computadora:</strong> todo queda en la carpeta <strong>data</strong> del sistema, sin ninguna copia en internet.</li>
        </ul>
        <blockquote>Un solo archivo, en un lugar que conoces.</blockquote>
        <p>Quien administra la instalación puede abrir ese archivo, ya sea desde la computadora o desde la cuenta de Vercel. Usa el Money de alguien en quien confíes.</p>
      </>,
    },
    {
      id: 'compartilhamento', titulo: 'Con quién se comparte',
      resumo: 'con nadie, aparte del alojamiento del sitio y de lo que tú mismo actives: notificaciones y Muse.',
      texto: <>
        <p>Money no vende, no alquila y no envía tus datos a terceros por su cuenta. No hay anuncios, herramientas de rastreo ni análisis de comportamiento.</p>
        <p>Cuando usas el sitio, Vercel guarda el archivo y procesa los accesos, solo para que el sistema funcione. Con Money instalado en una computadora, ni siquiera eso ocurre.</p>
        <p><strong>Notificaciones:</strong> si las activas, los avisos pasan por el servicio de tu navegador, que es de Google, Apple, Mozilla o Microsoft. El contenido va cifrado y solo tu dispositivo puede leerlo. Puedes desactivarlas en Ajustes.</p>
        <p><strong>Muse:</strong> si conectas el asistente de Meta, él consulta Money para responder en la conversación. Los gastos, cuentas, tarjetas y límites que consulte llegan a Meta y siguen las reglas de privacidad de ella. Tú eliges si solo ve o también anota. Al desconectarlo en Ajustes pierde el acceso al instante, pero lo que ya se dijo en la conversación sigue allí.</p>
        <p>Tus datos también salen del sistema cuando tú mismo exportas un archivo. A partir de ahí, cuidar ese archivo depende de ti.</p>
      </>,
    },
    {
      id: 'seguranca', titulo: 'Cómo se protege el acceso',
      resumo: 'contraseña cifrada, sesión con vencimiento y separación entre usuarios.',
      texto: <>
        <ul>
          <li><strong>Contraseña:</strong> pasa por una función creada para eso (scrypt), con una sal distinta para cada persona.</li>
          <li><strong>Sesión:</strong> el navegador recibe un código aleatorio que vence en 30 días. La base de datos guarda solo un resumen de ese código.</li>
          <li><strong>Intentos:</strong> después de cinco contraseñas equivocadas seguidas, el acceso pide una pausa.</li>
          <li><strong>Separación:</strong> cada consulta comprueba de quién es el registro antes de mostrar o cambiar cualquier cosa.</li>
        </ul>
        <p>Ninguna protección es absoluta. Money no cifra por su cuenta el archivo de la base de datos, por eso la seguridad de la computadora o de la cuenta de Vercel importa tanto como la del sistema.</p>
      </>,
    },
    {
      id: 'cookies', titulo: 'Cookies y almacenamiento en el navegador',
      resumo: 'una cookie para la sesión y otras para recordar tus elecciones en este navegador.',
      texto: <>
        <p>Money usa una cookie llamada <strong>money_sessao</strong>, necesaria para saber que entraste. Desaparece cuando sales o cuando vence.</p>
        <p>Si cambias el tema o el idioma en Ajustes, la elección queda en las cookies <strong>money_tema</strong> y <strong>money_idioma</strong> hasta un año. Solo guardan esa preferencia y nada sobre tu dinero.</p>
        <p>Si activas las notificaciones, la cookie <strong>money_aparelho</strong> recuerda hasta un año cuál de tus dispositivos es este, para desactivar solo ese. El navegador también anota si descartaste la invitación para activarlas.</p>
        <p>En el sitio, la cookie <strong>money_gravou</strong> guarda durante un minuto y medio el número de tu último guardado, para que la página siguiente ya muestre la novedad.</p>
        <p>Mientras creas la cuenta, el nombre y el correo se guardan temporalmente en la pestaña del navegador. Así puedes abrir estos términos y volver sin escribirlos otra vez. La contraseña no entra en ese borrador, que se borra al crear la cuenta o cerrar la pestaña.</p>
        <p>El navegador también anota que ya viste la animación de apertura, para que aparezca solo en la primera visita.</p>
      </>,
    },
    {
      id: 'seus-direitos', titulo: 'Tus derechos',
      resumo: 'la ley garantiza acceso, corrección, copia y eliminación. Casi todo está en Ajustes.',
      texto: <>
        <p>La Ley General de Protección de Datos de Brasil (Ley 13.709/2018) garantiza una serie de derechos sobre tu información. En Money, tú mismo ejerces la mayor parte de ellos:</p>
        <ul>
          <li><strong>Acceder:</strong> todos tus datos aparecen en las pantallas del sistema.</li>
          <li><strong>Corregir:</strong> cualquier registro puede editarse, incluso el nombre y el correo.</li>
          <li><strong>Llevártelos:</strong> exporta los movimientos en una planilla o todo en un solo archivo.</li>
          <li><strong>Eliminar:</strong> borra registros sueltos o la cuenta entera.</li>
          <li><strong>Retirar el consentimiento:</strong> basta con eliminar la cuenta.</li>
        </ul>
        <p>Para otros pedidos, habla con quien administra la instalación. También puedes acudir a la Autoridad Nacional de Protección de Datos de Brasil (ANPD).</p>
      </>,
    },
    {
      id: 'por-quanto-tempo', titulo: 'Por cuánto tiempo',
      resumo: 'mientras exista la cuenta.',
      texto: <>
        <p>Los registros se guardan hasta que los elimines. Al borrar la cuenta, el perfil, los movimientos y las sesiones se quitan de la base de datos en el mismo momento.</p>
        <p>En el sitio, las copias de seguridad automáticas se reemplazan los mismos días de las semanas siguientes, a medida que se usa el sistema. La eliminación no cambia los archivos que exportaste: si guardaste alguno, bórralo también.</p>
      </>,
    },
    {
      id: 'mudancas', titulo: 'Cambios en este texto',
      resumo: 'si cambia el tratamiento de los datos, este texto cambia antes.',
      texto: <p>La fecha de vigencia está al inicio de la página. Si algún día Money empieza a enviar tus datos a alguien más, aparte de lo que está aquí, tendrá que describirse antes y depender de tu consentimiento.</p>,
    },
    {
      id: 'perguntas', titulo: 'Preguntas frecuentes',
      texto: <Perguntas itens={[
        ['¿Alguien puede ver mis gastos?', 'En el sistema, solo quien entra con tu correo y contraseña. Quien administra la instalación tiene acceso al archivo de la base de datos.'],
        ['¿Money accede a mi cuenta del banco?', 'No. Escribes los movimientos o importas un extracto que descargaste del banco.'],
        ['¿Muse ve todo lo que tengo en Money?', 'Solo si lo conectas. Ve movimientos, cuentas, tarjetas, vencimientos y el límite del mes. La contraseña, el correo y las metas no se envían.'],
        ['¿Qué pasa con el extracto que importo?', 'El archivo se lee en el momento y se descarta. Solo quedan los movimientos que confirmes.'],
        ['¿Puedo usarlo sin internet?', 'Instalado en una computadora, sí. Por el sitio, hay que estar conectado.'],
      ]} />,
    },
  ],
};
