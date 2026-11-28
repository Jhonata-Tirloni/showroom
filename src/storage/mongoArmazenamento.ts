import { GridFSBucket, ObjectId, type MongoClient } from "mongodb";
import type { ArmazenamentoArquivos } from "./armazenamento";

const BUCKET = "conteudos";

const paraId = (chave: string): ObjectId | null => (/^[a-f0-9]{24}$/i.test(chave) ? new ObjectId(chave) : null);

/** Conteúdo no MongoDB via GridFS (sem o limite de 16 MB por documento). */
export function criarMongoArmazenamento(cliente: MongoClient, banco: string): ArmazenamentoArquivos {
  const bucket = new GridFSBucket(cliente.db(banco), { bucketName: BUCKET });

  return {
    async salvar(conteudo) {
      const id = new ObjectId();
      await new Promise<void>((resolve, reject) => {
        bucket.openUploadStreamWithId(id, id.toHexString()).on("finish", () => resolve()).on("error", reject).end(conteudo);
      });
      return id.toHexString();
    },

    async ler(chave) {
      const id = paraId(chave);
      if (!id || !(await bucket.find({ _id: id }).hasNext())) return null;
      const partes: Buffer[] = [];
      for await (const parte of bucket.openDownloadStream(id)) partes.push(parte as Buffer);
      return Buffer.concat(partes);
    },

    async remover(chaves) {
      for (const chave of chaves) {
        const id = paraId(chave);
        if (id && (await bucket.find({ _id: id }).hasNext())) await bucket.delete(id);
      }
    },
  };
}
