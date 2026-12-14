import { Button } from '../ui'

// For reading steps: marks the step done and moves on.
export default function ContinueButton({ complete, next, label = 'I am ready. Continue' }) {
  return (
    <Button
      className="w-full"
      onClick={() => {
        complete()
        next()
      }}
    >
      {label}
    </Button>
  )
}
