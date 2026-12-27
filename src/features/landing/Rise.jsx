import { motion } from 'motion/react'
import clsx from 'clsx'

const EASE = [0.2, 0.8, 0.2, 1]

/* A heading whose words come up one after the other, once, when it enters the screen. */
export default function Rise({ as: Tag = 'h2', children, className, delay = 0, now = false, ...rest }) {
  const words = children.split(' ')
  const play = now ? { animate: 'up' } : { whileInView: 'up', viewport: { once: true, margin: '-12% 0px' } }
  return (
    <Tag className={clsx('wide', className)} {...rest}>
      <span className="sr-only">{children}</span>
      <motion.span aria-hidden="true" initial="down" {...play} transition={{ staggerChildren: 0.07, delayChildren: delay }}>
        {words.map((word, i) => (
          <span key={i}>
            <span className="-mb-[0.22em] -mt-[0.1em] inline-block overflow-hidden pb-[0.22em] pt-[0.1em] align-bottom">
              <motion.span
                className="inline-block origin-bottom-left"
                variants={{ down: { y: '115%', rotate: 7 }, up: { y: 0, rotate: 0, transition: { duration: 0.75, ease: EASE } } }}
              >
                {word}
              </motion.span>
            </span>
            {i < words.length - 1 && ' '}
          </span>
        ))}
      </motion.span>
    </Tag>
  )
}
