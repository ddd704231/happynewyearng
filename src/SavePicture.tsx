import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { fileName, inKakao, onApple, toFile } from './saving'

type SavePictureProps = { picture: string; /** Opens this very card in another browser. */ link: string; hasPhoto: boolean; onClose: () => void }

/** The finished card, to be kept with a press of its own: phones only allow saving right after a touch. */
export function SavePicture({ picture, link, hasPhoto, onClose }: SavePictureProps) {
  const [failed, setFailed] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialogRef.current?.showModal() }, [])

  const file = toFile(picture)
  // on iPhones the share sheet is the way into the photo album
  const canShare = onApple && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

  const share = async () => {
    try {
      await navigator.share({ files: [file] })
      dialogRef.current?.close()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setFailed(true)
    }
  }

  return (
    <dialog ref={dialogRef} className="preview saving" aria-label="이미지 저장" onClose={onClose}>
      <img src={picture} alt="완성된 연하장" />
      <p>그림을 길게 누르면 저장할 수 있어요.</p>
      {canShare && <button className="button" onClick={share}>사진 앱에 저장하기</button>}
      {!canShare && !inKakao && <a className="button" href={picture} download={fileName}>이 폰에 저장하기</a>}
      {canShare && <p className="saving-tip" role="status">{failed ? '저장 창을 열지 못했어요. 그림을 길게 눌러 주세요.' : '창이 열리면 ‘이미지 저장’을 골라 주세요.'}</p>}
      {inKakao && <a className="text-button" href={`kakaotalk://web/openExternal?url=${encodeURIComponent(link)}`}>안 되면 다른 브라우저로 열기</a>}
      {inKakao && hasPhoto && <p className="saving-tip">다른 브라우저로 열면 넣은 사진은 빠져요.</p>}
      <button className="preview-close" aria-label="닫기" onClick={() => dialogRef.current?.close()}><X size={26} /></button>
    </dialog>
  )
}
