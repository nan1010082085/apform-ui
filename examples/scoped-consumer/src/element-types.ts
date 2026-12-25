import type {
  DialogInstance, FormInstance, FormRules, SelectInstance, TableInstance, TooltipInstance,
} from '@apform-ui/core/element'
import { ElLoadingDirective, ElPopoverDirective, ElMessageBox, ElMessage } from '@apform-ui/core/element'

interface Product { id: number; label: string }

export const formRules: FormRules<Product> = { label: [{ required: true, message: 'Required' }] }
export const elementServices = { ElLoadingDirective, ElPopoverDirective, ElMessageBox, ElMessage }

export function useInstances(
  form: FormInstance, table: TableInstance, dialog: DialogInstance,
  select: SelectInstance, tooltip: TooltipInstance, product: Product,
) {
  table.toggleRowSelection(product, true)
  dialog.handleClose()
  select.focus()
  tooltip.onClose()
  return form.validateField('label')
}
