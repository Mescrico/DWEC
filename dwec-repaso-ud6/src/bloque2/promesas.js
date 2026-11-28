// Bloque 2 · Promesas
// Explicación: web de DWEC → Practicar → UD 6.2 · Repaso para el Parcial 2 → Bloque 2 (y el apartado 3 de la UD6).
// Comprueba con:  docker compose run --rm web npm run comprobar 2
// En este bloque, NADA de async/await: todo con new Promise, then, catch, finally y los Promise.xxx.
import { ErrorTaller } from "../modelo/errores.js";

// 👀 EJEMPLO RESUELTO ─────────────────────────────────────────────────────────
// consultarStock(pieza, callback) es una función ANTIGUA, con callback: cuando termina llama a callback(error, unidades).
// La «promisificamos»: la llamamos dentro de new Promise y, en su callback, decidimos entre reject y resolve.
export function stockDe(pieza, consultarStock) {
  return new Promise((resolve, reject) => {
    consultarStock(pieza, (error, unidades) => {
      if (error) reject(error);
      else resolve(unidades);
    });
  });
}

// 🪜 ESCALERA ──────────────────────────────────────────────────────────────────
// 🪜 1 · Encadenar. buscarReparacion(id) da una promesa con { id, mecanico: "m1", … }, y buscarMecanico(idMecanico)
//        otra promesa con { id: "m1", nombre: "Lucía" }. Devuelve una promesa con el NOMBRE del mecánico de esa reparación.
//        (pista: si un then devuelve una promesa, el siguiente then recibe su valor; y con llaves, hace falta return)
export function nombreDelMecanico(id, buscarReparacion, buscarMecanico) {
  // Devolvemos la promesa
  return buscarReparacion(id)
    //La recibe otra promesa 
    .then((r) => buscarMecanico(r.mecanico))
    //que devuelve el nombre
    .then((n) => n.nombre)
}

// ✍️ TU TURNO ─────────────────────────────────────────────────────────────────
// ✍️ 1 · Como el ejemplo, pero para CUALQUIER función con callback: promisificar(fn) devuelve una función nueva que
//        recibe los mismos argumentos (sin el callback) y devuelve una promesa.
//        const stock = promisificar(consultarStock);   stock("Cadena") → promesa con las unidades
//        (pista: (...args) => new Promise(…) y, dentro, fn(...args, (error, valor) => …))
export function promisificar(fn) {
  // Devolvemos una funcion que recibe argumentos
  return (...args) => {
    // Esa funcion devuelve una promesa
    return new Promise((resolve, reject) => {
      // La promesa envuelve la funcion y dependiendo de si dio error o no devuelve x cosa
      fn(...args, (error, valor) => {
        if(error) {
          reject(error)
        } else {
          resolve(valor)
        }
      })
    })
  }
}

// ✍️ 2 · Una promesa que hace lo mismo que `promesa`, pero si tarda más de `ms`, se rechaza con
//        new ErrorTaller("Tiempo agotado", { ms }). Si `promesa` falla antes, el error es el SUYO.
//        (pista: Promise.race entre la promesa y otra que se rechaza a los ms milisegundos)
export function conTiempoLimite(promesa, ms) {
  //Creamos la otra promesa
  const otra = new Promise((resolve, reject) => {
    //que envuelve a un timeout que rechaza a los ms 
    setTimeout(() => reject(new ErrorTaller("Tiempo agotado", { ms })), ms)
  })

  //Para comprobar si promesa tarda menos que otra hacemos Promise.race para que salga la que termina antes
  return Promise.race([promesa, otra])
}

// ✍️ 3 · Pedir el precio de una pieza a varios proveedores A LA VEZ y quedarse con el más barato.
//        proveedores = { "Bicis Sur": fn, "Pedal": fn, … }; cada fn(pieza) da una promesa con el precio (o se rechaza).
//        Se cumple con { proveedor, precio, sinRespuesta: [los nombres de los que han fallado] }.
//        Si fallan TODOS, se rechaza con new ErrorTaller("Ningún proveedor responde", { pieza }).
//        Un proveedor que falla NO estropea a los demás: ¿Promise.all o Promise.allSettled?
export function compararProveedores(pieza, proveedores) {
  //Guardamos los nombres de los proveedores
  const nombres = Object.keys(proveedores)
  //Devolvemos una promesa que se cumple cuando todas las promesas de los proveedores se cumplen o fallan y hacemos un then con todos los resultados
  //Lo de proveedor[n](pieza) es para llamar a la funcion de cada proveedor con la pieza
  return Promise.allSettled(nombres.map((n) => proveedores[n](pieza))).then((resultadoPromesas) => {
    let barato = null;
    const sinRespuesta = [];
    //Recorremos todos los resultados de las promesas y vamos guardando el mas barato y los que fallaron
    for(let i = 0; i < resultadoPromesas.length; i++) {
      //Guardamos el nombre del proveedor y el resultado de la promesa
      const nombre = nombres[i];
      const resultado = resultadoPromesas[i];
      //Si el resultado es fulfilled y es el mas barato guardamos el proveedor y el precio
      if(resultado.status === "fulfilled") {
        if(barato === null || barato.precio > resultado.value) {
          barato = { "proveedor": nombre, "precio": resultado.value}
        }
      } else {
        // Si el resultado es rejected lo guardamos en la lista de sinRespuesta
        sinRespuesta.push(nombre)
      }
    }
    //Si despues de recorrerlos no ha habido ningun resultado fulfilled lanzamos un error
    if(barato === null) {
      throw new ErrorTaller("Ningún proveedor responde", { pieza });
    }
    //Devolvemos el proveedor mas barato y la lista de los que fallaron
    //Uso ...barato para guardar los atributos de barato para que no sea barato: barato
    return { ...barato, sinRespuesta: sinRespuesta}
  })
}
