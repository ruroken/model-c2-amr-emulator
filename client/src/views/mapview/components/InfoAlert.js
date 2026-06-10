// Copyright (C) 2017-2023 Quasi, Inc. All Rights Reserved.
import {useEffect, useState} from "react"
import {
  Button,
  Col,
  Modal,
  ModalBody,
  ModalHeader,
  Fade
} from "reactstrap"

const InfoAlert = ({ show, setShow, slides = [], onDisableClick = () => {} }) => {
  const [activeIndex, setActiveIndex] = useState(0)

  const closePopup = () => {
    setShow(!show)
    setActiveIndex(0)
  }

  const goNext = () => {
    const nextIndex = activeIndex === slides.length - 1 ? 0 : activeIndex + 1
    setActiveIndex(nextIndex)
  }

  const onClick = () => {
    if (activeIndex < slides.length - 1) {
      goNext()
    } else {
      closePopup()
    }
  }

  const disableAlert = () => {
    onDisableClick(activeIndex)

    if (activeIndex < slides.length - 1) {
      goNext()
    } else {
      closePopup()
    }
  }

  return (
    <Modal
      backdrop="static"
      keyboard={false}
      isOpen={show}
      toggle={closePopup}
      className="modal-dialog-centered modal-md"
    >
      <ModalHeader className='bg-transparent' toggle={closePopup} />
      <ModalBody className="px-sm-5 mx-50 pb-5">

        {slides.map((item, index) => {
          return activeIndex === index && (
            <Fade key={index}>
              <div>
                <div className="text-center mb-2">
                  <h1 className="mb-1">{item.heading}</h1>

                  {item.text.map((text, textIndex) => (
                    <div key={textIndex} className="mb-1" dangerouslySetInnerHTML={{__html: text}}/>
                ))}
                </div>

                <Col xs={12} className="text-center">
                  <Button onClick={onClick} color="primary" type="submit" className="me-1">
                    Ok
                  </Button>

                    <Button type="button" color="secondary" outline onClick={disableAlert}>
                      Don't show it again
                    </Button>
                </Col>
              </div>
            </Fade>
          )
        })}

      </ModalBody>
    </Modal>
  )
}

export default InfoAlert
