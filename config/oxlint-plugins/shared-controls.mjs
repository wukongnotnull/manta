function literalAttribute(node, name) {
  const value = node.attributes.find((attr) => attr.name?.name === name)?.value
  return value?.type === 'JSXExpressionContainer' ? value.expression.value : value?.value
}

function replacement(node) {
  const tag = node.name.name
  if (tag === 'select') {
    return 'ChoiceSelect or Select'
  }
  if (tag === 'input') {
    switch (literalAttribute(node, 'type')) {
      case 'checkbox':
        return 'Checkbox'
      case 'radio':
        return 'RadioGroup'
      case 'range':
        return 'Slider'
      case 'button':
      case 'submit':
      case 'reset':
        return 'Button'
    }
  }
  if (typeof tag !== 'string' || !/^[a-z]/.test(tag)) {
    return
  }
  switch (literalAttribute(node, 'role')) {
    case 'switch':
      return 'Switch'
    case 'button':
      return 'Button'
    case 'combobox':
      return tag === 'input' || tag === 'textarea'
        ? undefined
        : 'Select or Button variant="combobox"'
    case 'tab':
      return 'TabsTrigger'
    case 'radio':
      return 'SegmentedControl or RadioGroup'
    case 'checkbox':
      return 'Checkbox'
  }
  return tag === 'button' ? 'Button' : undefined
}

export default {
  meta: { name: 'manta' },
  rules: {
    'shared-controls': {
      create(context) {
        return {
          JSXOpeningElement(node) {
            const component = replacement(node)
            if (component) {
              // The changed-lines gate must also catch new styles on an existing multiline tag.
              context.report({
                node,
                message: `Use ${component} from components/ui. Document any required native semantics.`
              })
            }
          }
        }
      }
    }
  }
}
