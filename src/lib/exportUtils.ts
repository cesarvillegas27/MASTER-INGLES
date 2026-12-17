import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { UniversityNote, VerbEntry, VocabularyEntry } from '../types';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportVocabularyToCsv(vocab: VocabularyEntry[]) {
  const headers = [
    'Inglés',
    'Español',
    'Pronunciación sencilla',
    'Ejemplo en inglés',
    'Traducción del ejemplo',
    'Categoría',
    'Nivel CEFR',
    'Estado de dominio',
  ];
  const escape = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
  const rows = vocab.map((v) =>
    [
      v.english,
      v.spanish,
      (v.simplePronunciation || '').toLowerCase(),
      v.exampleEn,
      v.exampleEs,
      v.partOfSpeech,
      v.cefrLevel,
      v.masteryStatus,
    ]
      .map(escape)
      .join(',')
  );
  const csvContent = '\uFEFF' + [headers.map(escape).join(','), ...rows].join('\n');
  downloadBlob(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `english-master-vocabulario-${new Date().toISOString().slice(0, 10)}.csv`
  );
}

export function exportStudyDataToExcel(
  vocab: VocabularyEntry[],
  notes: UniversityNote[],
  verbs: VerbEntry[]
) {
  const wb = XLSX.utils.book_new();

  const vocabRows = vocab.map((v) => ({
    Inglés: v.english,
    Español: v.spanish,
    'Pronunciación sencilla': (v.simplePronunciation || '').toLowerCase(),
    IPA: v.ipa || '',
    'Ejemplo en inglés': v.exampleEn,
    'Traducción ejemplo': v.exampleEs,
    Categoría: v.partOfSpeech,
    Nivel: v.cefrLevel,
    Estado: v.masteryStatus,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(vocabRows), 'Vocabulario');

  const noteRows = notes.map((n) => ({
    Ciclo: n.academicCycle,
    Curso: n.course,
    Unidad: n.unit,
    Semana: n.week,
    Fecha: n.classDate,
    Tema: n.topic,
    Categoría: n.category,
    Título: n.title,
    'Contenido en inglés': n.englishContent,
    Traducción: n.translationEs,
    Pronunciación: (n.pronunciation || '').toLowerCase(),
    Explicación: n.explanationEs,
    Nivel: n.difficulty,
    Estado: n.masteryStatus,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(noteRows), 'Mi Universidad');

  const verbRows = verbs.map((v) => ({
    Base: v.base,
    Pasado: v.past,
    Participio: v.participle,
    Gerundio: v.gerund,
    '3ra Persona': v.thirdPerson,
    Español: v.spanish,
    Tipo: v.isRegular ? 'Regular' : 'Irregular',
    Nivel: v.level,
    Ejemplo: v.exampleEn,
    'Traducción ejemplo': v.exampleEs,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(verbRows), 'Diccionario Verbos');

  XLSX.writeFile(
    wb,
    `english-master-repositorio-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportStudyDataToPdf(
  vocab: VocabularyEntry[],
  notes: UniversityNote[]
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 48;

  const addLine = (text: string, size = 10, bold = false, gap = 14) => {
    if (y > 780) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const wrapped = doc.splitTextToSize(text, 500);
    doc.text(wrapped, 48, y);
    y += wrapped.length * gap;
  };

  addLine('ENGLISH MASTER — Repositorio Académico y Vocabulario', 16, true, 20);
  addLine(`Exportado el ${new Date().toLocaleDateString('es-PE')}`, 10, false, 20);

  if (vocab.length > 0) {
    addLine(`Vocabulario guardado (${vocab.length})`, 13, true, 18);
    vocab.slice(0, 100).forEach((v, i) => {
      addLine(
        `${i + 1}. ${v.english} [${(v.simplePronunciation || '').toLowerCase()}] — ${v.spanish}`,
        10,
        true,
        13
      );
      if (v.exampleEn) {
        addLine(`   Ej.: ${v.exampleEn} -> ${v.exampleEs}`, 9, false, 13);
      }
      y += 4;
    });
  }

  if (notes.length > 0) {
    y += 10;
    addLine(`Apuntes de Mi Universidad (${notes.length})`, 13, true, 18);
    notes.slice(0, 60).forEach((n, i) => {
      addLine(
        `${i + 1}. [${n.academicCycle} · ${n.course}] ${n.title} (${n.category})`,
        10,
        true,
        14
      );
      if (n.englishContent) addLine(`   Inglés: ${n.englishContent}`, 9, false, 12);
      if (n.translationEs) addLine(`   Español: ${n.translationEs}`, 9, false, 12);
      if (n.explanationEs) addLine(`   Nota: ${n.explanationEs}`, 9, false, 12);
      y += 6;
    });
  }

  doc.save(`english-master-apuntes-${new Date().toISOString().slice(0, 10)}.pdf`);
}
