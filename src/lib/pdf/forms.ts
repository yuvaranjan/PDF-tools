import {
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
} from 'pdf-lib'
import { loadPdfLibDoc, pdfBytesToBlob } from './common'

export type FormFieldType = 'text' | 'checkbox' | 'dropdown' | 'radio'

export interface FormFieldInfo {
  name: string
  type: FormFieldType
  value: string | boolean
  options?: string[]
}

export async function readPdfFormFields(file: File): Promise<FormFieldInfo[]> {
  const doc = await loadPdfLibDoc(file)
  const form = doc.getForm()
  const fields = form.getFields()
  const result: FormFieldInfo[] = []

  for (const field of fields) {
    const name = field.getName()
    if (field instanceof PDFTextField) {
      result.push({
        name,
        type: 'text',
        value: field.getText() ?? '',
      })
    } else if (field instanceof PDFCheckBox) {
      result.push({
        name,
        type: 'checkbox',
        value: field.isChecked(),
      })
    } else if (field instanceof PDFDropdown) {
      result.push({
        name,
        type: 'dropdown',
        value: field.getSelected()[0] ?? '',
        options: field.getOptions(),
      })
    } else if (field instanceof PDFOptionList) {
      result.push({
        name,
        type: 'dropdown',
        value: field.getSelected()[0] ?? '',
        options: field.getOptions(),
      })
    } else if (field instanceof PDFRadioGroup) {
      result.push({
        name,
        type: 'radio',
        value: field.getSelected() ?? '',
        options: field.getOptions(),
      })
    }
  }

  return result
}

export async function applyPdfFormValues(
  file: File,
  values: Record<string, string | boolean>,
  flatten: boolean,
): Promise<Blob> {
  const doc = await loadPdfLibDoc(file)
  const form = doc.getForm()

  for (const field of form.getFields()) {
    const name = field.getName()
    if (!(name in values)) continue
    const val = values[name]

    if (field instanceof PDFTextField && typeof val === 'string') {
      field.setText(val)
    } else if (field instanceof PDFCheckBox && typeof val === 'boolean') {
      if (val) field.check()
      else field.uncheck()
    } else if (
      (field instanceof PDFDropdown || field instanceof PDFOptionList) &&
      typeof val === 'string'
    ) {
      if (val && field.getOptions().includes(val)) field.select(val)
      else if (!val) field.clear()
    } else if (field instanceof PDFRadioGroup && typeof val === 'string') {
      if (val && field.getOptions().includes(val)) field.select(val)
      else if (!val) field.clear()
    }
  }

  if (flatten) {
    form.flatten()
  }

  return pdfBytesToBlob(await doc.save())
}
